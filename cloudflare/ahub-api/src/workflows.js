import { notifyUserDevices } from "./push.js";

const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const fail=(message,status=400)=>json({message},status);
const uid=()=>crypto.randomUUID();
const stamp=()=>new Date().toISOString();
const parse=value=>{try{return JSON.parse(value||"{}")}catch{return {}}};
const officers=["sector","district","province","rab"];
function inScope(user,row){
 if(["rab","nsg"].includes(user.portal))return true;
 if(user.portal==="province")return !!user.province&&row.province===user.province;
 if(user.portal==="district")return !!user.province&&!!user.district&&row.province===user.province&&row.district===user.district;
 if(user.portal==="sector")return !!user.province&&!!user.district&&!!user.sector&&row.province===user.province&&row.district===user.district&&row.sector===user.sector;
 return false;
}
async function notify(env,userId,type,title,message,url){
 const id=uid(),time=stamp();
 await env.DB.prepare("INSERT INTO notifications(id,user_id,type,payload_json,created_at) VALUES(?,?,?,?,?)").bind(id,userId,type,JSON.stringify({title,message}),time).run();
 await notifyUserDevices(env,userId,{title,body:message,url,tag:type+"-"+id});
 const user=await env.DB.prepare("SELECT email,full_name FROM users WHERE id=?").bind(userId).first();
 if(env.EMAILS_ENABLED==="true"&&user?.email&&env.RESEND_API_KEY&&env.EMAIL_FROM){
  try{const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{authorization:"Bearer "+env.RESEND_API_KEY,"content-type":"application/json"},body:JSON.stringify({from:env.EMAIL_FROM,to:[user.email],subject:title,text:"Hello "+user.full_name+",\n\n"+message+"\n\nAHub — Rwanda agriculture and marketplace."})});if(!r.ok)console.error("Resend workflow notification failed",r.status,(await r.text()).slice(0,160));}
  catch(error){console.error("Resend workflow notification failed",String(error?.message||error));}
 }
}

export async function handleWorkflow(request,env,user,resource,id,action,payload){
 const method=request.method,now=stamp();
 if(resource==="market/demand"){
  if(method==="POST"&&!id&&user.portal==="customer"){
   const title=String(payload.title||payload.productName||"").trim(),quantity=Number(payload.quantity);
   if(!title||!(quantity>0))return fail("Product name and a positive quantity are required.");
   const data={...payload,title,quantity,province:String(payload.province||user.province||""),district:String(payload.district||user.district||""),sector:String(payload.sector||user.sector||""),customerName:user.full_name,customerType:user.customer_type||""};
   const key=uid();await env.DB.prepare("INSERT INTO demand_requests(id,customer_id,status,data_json,created_at,updated_at) VALUES(?,?,'open',?,?,?)").bind(key,user.id,JSON.stringify(data),now,now).run();
   const farmers=await env.DB.prepare("SELECT id FROM users WHERE portal='farmer' AND status='active' AND (?='' OR province=?) AND (?='' OR district=?) AND (?='' OR sector=?)").bind(data.province,data.province,data.district,data.district,data.sector,data.sector).all();
   for(const farmer of farmers.results||[])await notify(env,farmer.id,"demand","New customer demand",data.quantity+" "+(data.unit||"units")+" of "+title+" is requested in your area.","/farmer/market");
   return json({data:{id:key,customerId:user.id,status:"open",...data,offers:[],createdAt:now}},201);
  }
  if(method==="GET"&&!id){
   const rows=user.portal==="customer"
    ? await env.DB.prepare("SELECT * FROM demand_requests WHERE customer_id=? ORDER BY created_at DESC LIMIT 100").bind(user.id).all()
    : await env.DB.prepare("SELECT * FROM demand_requests WHERE status='open' ORDER BY created_at DESC LIMIT 300").all();
   const data=[];
   for(const row of rows.results||[]){
    const d=parse(row.data_json);
    if(user.portal==="farmer"&&((d.province&&d.province!==user.province)||(d.district&&d.district!==user.district)||(d.sector&&d.sector!==user.sector)))continue;
    const item={...d,id:row.id,customerId:row.customer_id,status:row.status,createdAt:row.created_at,updatedAt:row.updated_at};
    if(user.portal==="customer"){
     const offers=await env.DB.prepare("SELECT o.*,u.full_name AS farmer_name,u.province,u.district,u.sector FROM demand_offers o JOIN users u ON u.id=o.farmer_id WHERE o.request_id=? ORDER BY o.created_at DESC").bind(row.id).all();
     item.offers=(offers.results||[]).map(x=>({...x,farmer:{id:x.farmer_id,fullName:x.farmer_name,province:x.province,district:x.district,sector:x.sector},delivery:parse(x.delivery_json)}));
    }else item.myOffer=await env.DB.prepare("SELECT id,status FROM demand_offers WHERE request_id=? AND farmer_id=?").bind(row.id,user.id).first();
    data.push(item);
   }
   return json({data});
  }
  if(id&&method==="GET"){
   const row=await env.DB.prepare("SELECT * FROM demand_requests WHERE id=?").bind(id).first();if(!row)return fail("Demand request not found.",404);
   const d=parse(row.data_json);if(user.portal==="customer"&&row.customer_id!==user.id)return fail("Demand request not found.",404);
   if(user.portal==="farmer"&&((d.province&&d.province!==user.province)||(d.district&&d.district!==user.district)||(d.sector&&d.sector!==user.sector)))return fail("Demand request not found.",404);
   const offers=await env.DB.prepare("SELECT o.*,u.full_name AS farmer_name,u.province,u.district,u.sector FROM demand_offers o JOIN users u ON u.id=o.farmer_id WHERE o.request_id=? ORDER BY o.created_at DESC").bind(id).all();
   return json({data:{...d,id:row.id,customerId:row.customer_id,status:row.status,offers:(offers.results||[]).map(x=>({...x,farmer:{id:x.farmer_id,fullName:x.farmer_name,province:x.province,district:x.district,sector:x.sector},delivery:parse(x.delivery_json)}))}});
  }
  if(id&&action==="interest"&&method==="POST"&&user.portal==="farmer"){
   const row=await env.DB.prepare("SELECT * FROM demand_requests WHERE id=? AND status='open'").bind(id).first();if(!row)return fail("Open demand request not found.",404);
   const d=parse(row.data_json);if((d.province&&d.province!==user.province)||(d.district&&d.district!==user.district)||(d.sector&&d.sector!==user.sector))return fail("This request is outside your assigned region.",403);
   const existing=await env.DB.prepare("SELECT id FROM app_events WHERE domain='demand_interest' AND record_id=? AND actor_id=?").bind(id,user.id).first();
   if(!existing)await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,'demand_interest',?,?,'interest',?)").bind(uid(),id,user.id,JSON.stringify(payload)).run();
   return json({data:{requestId:id,farmerId:user.id,interested:true}},existing?200:201);
  }
  if(id&&action==="offers"&&method==="POST"&&user.portal==="farmer"){
   const row=await env.DB.prepare("SELECT * FROM demand_requests WHERE id=? AND status='open'").bind(id).first();if(!row)return fail("Open demand request not found.",404);
   const d=parse(row.data_json);if((d.province&&d.province!==user.province)||(d.district&&d.district!==user.district)||(d.sector&&d.sector!==user.sector))return fail("This request is outside your assigned region.",403);
   const quantity=Number(payload.quantity??d.quantity),price=Number(payload.unitPrice??payload.price);
   if(!(quantity>0)||!(price>=0)||Number(d.quantity)>0&&quantity>Number(d.quantity))return fail("Provide a valid offer quantity and price not exceeding the requested quantity.");
   let product=null;if(payload.productId){product=await env.DB.prepare("SELECT * FROM products WHERE id=? AND farmer_id=? AND status IN ('active','available')").bind(payload.productId,user.id).first();if(!product||Number(product.quantity)<quantity)return fail("Your selected product is unavailable in the offered quantity.",409);}
   const existing=await env.DB.prepare("SELECT id FROM demand_offers WHERE request_id=? AND farmer_id=? AND status='pending'").bind(id,user.id).first();if(existing)return fail("You already have a pending offer for this request.",409);
   const key=uid(),delivery={method:payload.deliveryMethod||"pickup",location:payload.deliveryLocation||"",estimatedAt:payload.estimatedAt||null};
   await env.DB.prepare("INSERT INTO demand_offers(id,request_id,farmer_id,product_id,quantity,unit_price,currency,status,note,delivery_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'pending',?,?,?,?)").bind(key,id,user.id,product?.id||null,quantity,price,payload.currency||"RWF",String(payload.note||"").slice(0,1000),JSON.stringify(delivery),now,now).run();
   await notify(env,row.customer_id,"demand_offer","A farmer sent an offer",user.full_name+" offered "+quantity+" "+(d.unit||"units")+" of "+d.title+" at "+price+" "+(payload.currency||"RWF")+" per unit.","/customer/market");
   return json({data:{id:key,requestId:id,farmerId:user.id,productId:product?.id||null,quantity,unitPrice:price,currency:payload.currency||"RWF",status:"pending",note:payload.note||"",delivery,createdAt:now}},201);
  }
  const decision=String(action||"").match(/^offers\/([^/]+)\/(accept|reject|withdraw)$/);
  if(id&&decision&&method==="POST"){
   const offer=await env.DB.prepare("SELECT o.*,d.customer_id,d.status AS request_status,d.data_json AS request_json,p.title AS product_title FROM demand_offers o JOIN demand_requests d ON d.id=o.request_id LEFT JOIN products p ON p.id=o.product_id WHERE o.id=? AND o.request_id=?").bind(decision[1],id).first();
   if(!offer)return fail("Offer not found.",404);
   const choice=decision[2];
   if(["accept","reject"].includes(choice)){if(user.portal!=="customer"||offer.customer_id!==user.id)return fail("Only the requesting customer can respond to this offer.",403);}
   else if(user.portal!=="farmer"||offer.farmer_id!==user.id)return fail("Only the offering farmer can withdraw this offer.",403);
   if(offer.status!=="pending"||offer.request_status!=="open")return fail("This offer is no longer available.",409);
   if(choice!=="accept"){
    await env.DB.prepare("UPDATE demand_offers SET status=?,updated_at=? WHERE id=? AND status='pending'").bind(choice==="reject"?"rejected":"withdrawn",now,offer.id).run();
    await notify(env,choice==="reject"?offer.farmer_id:offer.customer_id,"demand_offer","Offer "+choice+"ed","An offer for "+parse(offer.request_json).title+" was "+(choice==="reject"?"declined":"withdrawn")+".",choice==="reject"?"/farmer/market":"/customer/market");
    return json({data:{offerId:offer.id,status:choice==="reject"?"rejected":"withdrawn"}});
   }
   const d=parse(offer.request_json),orderId=uid(),itemId=uid(),total=Number(offer.quantity)*Number(offer.unit_price);
   if(offer.product_id){const p=await env.DB.prepare("SELECT quantity,status FROM products WHERE id=? AND farmer_id=?").bind(offer.product_id,offer.farmer_id).first();if(!p||!["active","available"].includes(p.status)||Number(p.quantity)<Number(offer.quantity))return fail("The offered product is no longer available.",409);}
   const delivery={deliveryMethod:parse(offer.delivery_json).method||"pickup",deliveryAddress:{instructions:parse(offer.delivery_json).location||""},paymentMethod:"cash_on_delivery",offerId:offer.id,events:[{status:"requested",note:"Created from accepted demand offer",actorId:user.id,at:now}]};
   const statements=[
    env.DB.prepare("INSERT INTO orders(id,customer_id,farmer_id,status,total_amount,currency,delivery_json,created_at,updated_at) VALUES(?,?,?,'requested',?,?,?,?,?)").bind(orderId,offer.customer_id,offer.farmer_id,total,offer.currency,JSON.stringify(delivery),now,now),
    env.DB.prepare("INSERT INTO order_items(id,order_id,product_id,title_snapshot,quantity,unit_price,line_total) VALUES(?,?,?,?,?,?,?)").bind(itemId,orderId,offer.product_id,d.title||offer.product_title||"Product",offer.quantity,offer.unit_price,total),
    env.DB.prepare("UPDATE demand_offers SET status='accepted',updated_at=? WHERE id=? AND status='pending'").bind(now,offer.id),
    env.DB.prepare("UPDATE demand_requests SET status='fulfilled',updated_at=? WHERE id=? AND status='open'").bind(now,id),
    env.DB.prepare("UPDATE demand_offers SET status='rejected',updated_at=? WHERE request_id=? AND id!=? AND status='pending'").bind(now,id,offer.id)
   ];
   if(offer.product_id)statements.push(env.DB.prepare("UPDATE products SET quantity=quantity-?,status=CASE WHEN quantity-?<=0 THEN 'soldout' ELSE status END,updated_at=? WHERE id=? AND quantity>=?").bind(offer.quantity,offer.quantity,now,offer.product_id,offer.quantity));
   await env.DB.batch(statements);
   await notify(env,offer.farmer_id,"order","Your offer was accepted","The customer accepted your offer for "+(d.title||"the requested product")+". A new order was created.","/farmer/orders");
   return json({data:{id:orderId,orderId,status:"requested",customerId:offer.customer_id,farmerId:offer.farmer_id,totalAmount:total,currency:offer.currency,offerId:offer.id}},201);
  }
  if(id&&action==="status"&&method==="PATCH"&&user.portal==="customer"){
   const row=await env.DB.prepare("SELECT * FROM demand_requests WHERE id=? AND customer_id=?").bind(id,user.id).first();if(!row)return fail("Demand request not found.",404);
   const status=String(payload.status||"");if(!["open","closed","cancelled"].includes(status))return fail("Invalid demand status.");
   await env.DB.prepare("UPDATE demand_requests SET status=?,updated_at=? WHERE id=?").bind(status,now,id).run();return json({data:{id,status}});
  }
  return fail("Unsupported demand request action.",405);
 }
 if(resource==="prices"){
  if(method==="GET"){
   const today=now.slice(0,10),rows=await env.DB.prepare("SELECT * FROM official_prices WHERE (status='published' AND effective_from<=? AND (effective_to IS NULL OR effective_to='' OR effective_to>=?)) OR (?='rab' AND status='draft') ORDER BY effective_from DESC LIMIT 500").bind(today,today,user.portal).all();
   const items=(rows.results||[]).filter(x=>["rab","nsg"].includes(user.portal)||(!x.province||x.province===user.province)&&(!user.district||!x.district||x.district===user.district)&&(!user.sector||!x.sector||x.sector===user.sector));
   return json({data:items.map(x=>({...x,...parse(x.data_json)}))});
  }
  if(method==="POST"&&user.portal==="rab"){
   const name=String(payload.productName||payload.title||"").trim(),category=String(payload.category||"").trim(),unit=String(payload.unit||"").trim(),price=Number(payload.price),from=String(payload.effectiveFrom||"").slice(0,10),to=payload.effectiveTo?String(payload.effectiveTo).slice(0,10):null;
   if(!name||!category||!unit||!(price>=0)||!/^\d{4}-\d{2}-\d{2}$/.test(from))return fail("Product, category, unit, non-negative price and a valid effective-from date are required.");
   if(to&&(!/^\d{4}-\d{2}-\d{2}$/.test(to)||to<from))return fail("Effective-to date must be on or after effective-from date.");
   const province=String(payload.province||""),district=String(payload.district||""),sector=String(payload.sector||"");if(district&&!province||sector&&!district)return fail("A sector requires a district and a district requires a province.");
   const key=uid(),data={...payload,productName:name,category,unit,price,currency:payload.currency||"RWF",effectiveFrom:from,effectiveTo:to,province,district,sector,createdBy:user.id};
   await env.DB.prepare("INSERT INTO official_prices(id,product_name,category,unit,price,currency,province,district,sector,effective_from,effective_to,status,created_by,created_at,updated_at,data_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,?,?)").bind(key,name,category,unit,price,data.currency,province,district,sector,from,to,user.id,now,now,JSON.stringify(data)).run();
   await env.DB.prepare("INSERT INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json) VALUES(?,?,'official_price_published','official_price',?,?)").bind(uid(),user.id,key,JSON.stringify(data)).run();
   return json({data:{id:key,...data,status:"draft",createdAt:now,approvalRequired:true}},201);
  }
  if(id&&method==="PATCH"&&user.portal==="rab"){
   const row=await env.DB.prepare("SELECT * FROM official_prices WHERE id=?").bind(id).first();if(!row)return fail("Price record not found.",404);
   const status=String(payload.status||"");
   if(status==="published"){
    if(row.status!=="draft"||row.created_by===user.id)return fail("A different RAB administrator must approve this draft price.",403);
    await env.DB.prepare("UPDATE official_prices SET status='published',approved_by=?,approved_at=?,updated_at=? WHERE id=? AND status='draft'").bind(user.id,now,now,id).run();
    await env.DB.prepare("INSERT INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json) VALUES(?,?,'official_price_approved','official_price',?,?)").bind(uid(),user.id,id,JSON.stringify({createdBy:row.created_by,approvedBy:user.id})).run();
    return json({data:{id,status:"published",approvedBy:user.id,approvedAt:now}});
   }
   if(!["withdrawn","expired"].includes(status))return fail("Use published for approval or withdrawn/expired for lifecycle changes.");
   await env.DB.prepare("UPDATE official_prices SET status=?,updated_at=? WHERE id=? AND status IN ('draft','published')").bind(status,now,id).run();
   await env.DB.prepare("INSERT INTO audit_logs(id,actor_id,action,resource_type,resource_id,details_json) VALUES(?,?,'official_price_status_changed','official_price',?,?)").bind(uid(),user.id,id,JSON.stringify({status})).run();return json({data:{id,status}});
  }
  return fail("Unsupported official price action.",405);
 }
 if(resource==="deliveries"){
  if(method==="GET"&&!id){
   const owner=user.portal==="farmer"?"o.farmer_id":"o.customer_id";
   const rows=await env.DB.prepare("SELECT d.*,o.customer_id,o.farmer_id,o.status AS order_status FROM delivery_records d JOIN orders o ON o.id=d.order_id WHERE "+owner+"=? ORDER BY d.updated_at DESC LIMIT 200").bind(user.id).all();
   return json({data:(rows.results||[]).map(x=>({...x,events:parse(x.events_json)}))});
  }
  if(id&&method==="GET"){
   const row=await env.DB.prepare("SELECT d.*,o.customer_id,o.farmer_id,o.status AS order_status FROM delivery_records d JOIN orders o ON o.id=d.order_id WHERE d.order_id=? AND (o.customer_id=? OR o.farmer_id=?)").bind(id,user.id,user.id).first();
   if(!row)return fail("Delivery record not found.",404);return json({data:{...row,events:parse(row.events_json)}});
  }
  if(id&&method==="POST"&&user.portal==="farmer"){
   const order=await env.DB.prepare("SELECT * FROM orders WHERE id=? AND farmer_id=?").bind(id,user.id).first();if(!order)return fail("Order not found.",404);
   if(!["confirmed","processing","ready","out_for_delivery"].includes(order.status))return fail("Accept the order before creating delivery tracking.",409);
   const existing=await env.DB.prepare("SELECT * FROM delivery_records WHERE order_id=?").bind(id).first(),key=existing?.id||uid(),events=[...parse(existing?.events_json||"[]"),{status:"preparing",actorId:user.id,at:now,note:String(payload.note||"Delivery tracking started")}];
   await env.DB.prepare("INSERT INTO delivery_records(id,order_id,created_by,status,carrier_name,tracking_code,estimated_at,events_json,created_at,updated_at) VALUES(?,?,?,'preparing',?,?,?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET carrier_name=excluded.carrier_name,tracking_code=excluded.tracking_code,estimated_at=excluded.estimated_at,updated_at=excluded.updated_at").bind(key,id,user.id,String(payload.carrierName||""),String(payload.trackingCode||""),payload.estimatedAt||null,JSON.stringify(events),now,now).run();
   return json({data:{id:key,orderId:id,status:"preparing",carrierName:payload.carrierName||"",trackingCode:payload.trackingCode||"",estimatedAt:payload.estimatedAt||null,events}},existing?200:201);
  }
  if(id&&method==="PATCH"){
   const row=await env.DB.prepare("SELECT d.*,o.customer_id,o.farmer_id FROM delivery_records d JOIN orders o ON o.id=d.order_id WHERE d.order_id=? AND (o.customer_id=? OR o.farmer_id=?)").bind(id,user.id,user.id).first();if(!row)return fail("Delivery record not found.",404);
   const next=String(payload.status||""),farmerTransitions={preparing:["ready","cancelled"],ready:["dispatched","out_for_delivery","cancelled"],dispatched:["out_for_delivery","delivered"],out_for_delivery:["delivered"]},customerTransitions={ready:["collected"],delivered:["collected"]};
   const allowed=user.portal==="farmer"?farmerTransitions[row.status]||[]:customerTransitions[row.status]||[];if(!allowed.includes(next))return fail("That delivery transition is not permitted from the current status.",409);
   const events=[...parse(row.events_json),{status:next,actorId:user.id,at:now,note:String(payload.note||"")}];
   await env.DB.prepare("UPDATE delivery_records SET status=?,delivered_at=CASE WHEN ? IN ('delivered','collected') THEN ? ELSE delivered_at END,events_json=?,updated_at=? WHERE id=?").bind(next,next,now,JSON.stringify(events),now,row.id).run();
   if(["ready","dispatched","out_for_delivery"].includes(next))await env.DB.prepare("UPDATE orders SET status=?,updated_at=? WHERE id=?").bind(next,now,id).run();
   if(["collected","delivered"].includes(next))await env.DB.prepare("UPDATE orders SET status='completed',updated_at=? WHERE id=?").bind(now,id).run();
   const recipient=user.portal==="farmer"?row.customer_id:row.farmer_id;await notify(env,recipient,"delivery","Delivery status updated","Your delivery is now "+next+".",user.portal==="farmer"?"/customer/orders":"/farmer/orders");
   return json({data:{orderId:id,status:next,events}});
  }
  return fail("Unsupported delivery action.",405);
 }
 if(resource==="veterinary/cases"){
  const getCase=async()=>env.DB.prepare("SELECT * FROM veterinary_cases WHERE id=?").bind(id).first();
  if(id&&action==="history"&&method==="GET"){
   const row=await getCase();if(!row||user.portal==="farmer"&&row.farmer_id!==user.id||user.portal!=="farmer"&&!inScope(user,row))return fail("Case not found.",404);
   return json({data:parse(row.data_json).history||[]});
  }
  if(id&&action==="assign"&&method==="POST"&&["district","province","rab"].includes(user.portal)){
   const row=await getCase();if(!row||!inScope(user,row))return fail("Case not found.",404);
   const target=await env.DB.prepare("SELECT id,portal,province,district,sector FROM users WHERE id=? AND status='active'").bind(String(payload.officerId||"")).first();if(!target)return fail("Active officer not found.",404);
   const expected=user.portal==="district"?"sector":user.portal==="province"?"district":"province";
   if(target.portal!==expected||target.province!==row.province||expected!=="province"&&target.district!==row.district||expected==="sector"&&target.sector!==row.sector)return fail("Select an officer in the correct jurisdiction.",403);
   const d=parse(row.data_json),history=[...(d.history||[]),{action:"assigned",actorId:user.id,officerId:target.id,at:now,note:String(payload.note||"")}];
   await env.DB.prepare("UPDATE veterinary_cases SET assigned_officer_id=?,status='assigned',data_json=?,updated_at=? WHERE id=?").bind(target.id,JSON.stringify({...d,history}),now,id).run();
   await notify(env,target.id,"veterinary_case","Veterinary case assigned","A case has been assigned to you.","/reported-problems");return json({data:{id,assignedOfficerId:target.id,status:"assigned"}});
  }
  if(id&&action==="escalate"&&method==="POST"&&officers.includes(user.portal)){
   const row=await getCase();if(!row||!inScope(user,row))return fail("Case not found.",404);
   const next={sector:"district",district:"province",province:"rab"}[user.portal];if(!next)return fail("This case cannot be escalated further.",403);
   const d=parse(row.data_json),history=[...(d.history||[]),{action:"escalated",from:user.portal,to:next,actorId:user.id,at:now,note:String(payload.note||"")}];
   await env.DB.prepare("UPDATE veterinary_cases SET status='escalated',data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify({...d,escalatedTo:next,history}),now,id).run();
   const targets=next==="rab"?await env.DB.prepare("SELECT id FROM users WHERE portal='rab' AND status='active'").all():await env.DB.prepare("SELECT id FROM users WHERE portal=? AND status='active' AND province=? AND (?='' OR district=?)").bind(next,row.province,next==="province"?"":row.district,next==="province"?"":row.district).all();
   for(const target of targets.results||[])await notify(env,target.id,"veterinary_escalation","Veterinary case escalated","A veterinary case requires your review.","/reported-problems");
   return json({data:{id,status:"escalated",escalatedTo:next}});
  }
  if(id&&action==="close"&&method==="POST"&&["district","province","rab"].includes(user.portal)){
   const row=await getCase();if(!row||!inScope(user,row))return fail("Case not found.",404);
   const d=parse(row.data_json),history=[...(d.history||[]),{action:"closed",actorId:user.id,at:now,note:String(payload.note||"")}];
   await env.DB.prepare("UPDATE veterinary_cases SET status='closed',data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify({...d,closureNote:String(payload.note||""),history}),now,id).run();
   await notify(env,row.farmer_id,"veterinary_case","Veterinary case closed","Your veterinary case has been closed.","/farmer/issues");return json({data:{id,status:"closed"}});
  }
  if(id&&action==="reopen"&&method==="POST"&&["district","province","rab"].includes(user.portal)){
   const row=await getCase();if(!row||!inScope(user,row))return fail("Case not found.",404);
   const d=parse(row.data_json),history=[...(d.history||[]),{action:"reopened",actorId:user.id,at:now,note:String(payload.note||"")}];
   await env.DB.prepare("UPDATE veterinary_cases SET status='open',data_json=?,updated_at=? WHERE id=?").bind(JSON.stringify({...d,history}),now,id).run();return json({data:{id,status:"open"}});
  }
  return null;
 }
 if(resource==="veterinary/campaigns"){
  if(method==="GET"){
   const rows=await env.DB.prepare("SELECT * FROM app_records WHERE domain='vaccination_campaigns' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 300").all();
   return json({data:(rows.results||[]).filter(x=>inScope(user,{province:x.province,district:x.district,sector:x.sector})).map(x=>({id:x.id,...parse(x.data_json),status:x.status,createdAt:x.created_at}))});
  }
  if(method==="POST"&&officers.includes(user.portal)){
   const title=String(payload.title||"").trim(),start=String(payload.startDate||""),end=String(payload.endDate||"");if(!title||!start||!end||end<start)return fail("Campaign title and valid start/end dates are required.");
   const province=String(payload.province||user.province||""),district=String(payload.district||user.district||""),sector=String(payload.sector||user.sector||"");
   if(user.portal==="sector"&&(province!==user.province||district!==user.district||sector!==user.sector)||user.portal==="district"&&(province!==user.province||district!==user.district)||user.portal==="province"&&province!==user.province)return fail("Campaign target is outside your assigned jurisdiction.",403);
   const key=uid(),data={...payload,title,startDate:start,endDate:end,province,district,sector,createdBy:user.id};
   await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,'vaccination_campaigns',?,?,?,?, 'planned',?,?,?)").bind(key,user.id,province,district,sector,JSON.stringify(data),now,now).run();
   const farmers=await env.DB.prepare("SELECT id FROM users WHERE portal='farmer' AND status='active' AND (?='' OR province=?) AND (?='' OR district=?) AND (?='' OR sector=?)").bind(province,province,district,district,sector,sector).all();
   for(const f of farmers.results||[])await notify(env,f.id,"vaccination_campaign","Vaccination campaign",title+" — "+start+" to "+end,"/farmer/updates");
   return json({data:{id:key,...data,status:"planned"}},201);
  }
  if(id&&method==="PATCH"&&officers.includes(user.portal)){
   const row=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain='vaccination_campaigns' AND deleted_at IS NULL").bind(id).first();if(!row||!inScope(user,{province:row.province,district:row.district,sector:row.sector}))return fail("Campaign not found.",404);
   const status=String(payload.status||row.status);if(!["planned","active","completed","cancelled"].includes(status))return fail("Invalid campaign status.");
   const data={...parse(row.data_json),...payload};await env.DB.prepare("UPDATE app_records SET status=?,data_json=?,updated_at=? WHERE id=?").bind(status,JSON.stringify(data),now,id).run();return json({data:{id,...data,status}});
  }
  return fail("Unsupported campaign action.",405);
 }
 if(resource==="admin/regions"){
  if(method==="GET"&&["rab","nsg","province","district"].includes(user.portal)){
   const rows=await env.DB.prepare("SELECT * FROM app_records WHERE domain='admin_regions' AND deleted_at IS NULL ORDER BY created_at").all();
   return json({data:(rows.results||[]).filter(x=>inScope(user,{province:x.province,district:x.district,sector:x.sector})).map(x=>({id:x.id,...parse(x.data_json),status:x.status}))});
  }
  if(method==="POST"&&user.portal==="rab"){
   const level=String(payload.level||"").toLowerCase(),name=String(payload.name||"").trim(),province=String(payload.province||""),district=String(payload.district||""),sector=String(payload.sector||"");
   if(!["province","district","sector"].includes(level)||!name||level==="district"&&!province||level==="sector"&&(!province||!district))return fail("Provide a valid region level, name and parent region.");
   const duplicate=await env.DB.prepare("SELECT id FROM app_records WHERE domain='admin_regions' AND deleted_at IS NULL AND json_extract(data_json,'$.level')=? AND lower(json_extract(data_json,'$.name'))=lower(?) AND province=? AND district=?").bind(level,name,province,district).first();if(duplicate)return fail("That region already exists.",409);
   const key=uid(),data={...payload,level,name,province,district,sector};await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,'admin_regions',?,?,?,?, 'active',?,?,?)").bind(key,user.id,province,district,sector,JSON.stringify(data),now,now).run();return json({data:{id:key,...data,status:"active"}},201);
  }
  if(id&&method==="PATCH"&&user.portal==="rab"){
   const row=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain='admin_regions'").bind(id).first();if(!row)return fail("Region not found.",404);
   const status=String(payload.status||row.status);if(!["active","inactive"].includes(status))return fail("Invalid region status.");await env.DB.prepare("UPDATE app_records SET status=?,updated_at=? WHERE id=?").bind(status,now,id).run();return json({data:{id,status}});
  }
  return fail("Unsupported region action.",405);
 }
 if(resource==="admin/officers"){
  if(method==="GET"&&["rab","nsg","province","district"].includes(user.portal)){
   const rows=await env.DB.prepare("SELECT id,full_name AS fullName,email,phone,portal,role,status,province,district,sector,position FROM users WHERE portal IN ('sector','district','province','rab') ORDER BY portal,province,district,sector").all();
   return json({data:(rows.results||[]).filter(x=>["rab","nsg"].includes(user.portal)||inScope(user,{province:x.province,district:x.district,sector:x.sector}))});
  }
  if(id&&method==="PATCH"&&user.portal==="rab"){
   const row=await env.DB.prepare("SELECT * FROM users WHERE id=? AND portal IN ('sector','district','province')").bind(id).first();if(!row)return fail("Officer not found.",404);
   const province=String(payload.province??row.province),district=String(payload.district??row.district),sector=String(payload.sector??row.sector);
   if(row.portal==="province"&&!province||row.portal==="district"&&(!province||!district)||row.portal==="sector"&&(!province||!district||!sector))return fail("Officer assignment requires a complete region.");
   await env.DB.prepare("UPDATE users SET province=?,district=?,sector=?,region_scope=?,updated_at=? WHERE id=?").bind(province,district,sector,sector||district||province,now,id).run();return json({data:{id,province,district,sector}});
  }
  return fail("Unsupported officer action.",405);
 }
 if(resource==="admin/catalog"){
  if(method==="GET"){
   const rows=await env.DB.prepare("SELECT * FROM app_records WHERE domain='agricultural_catalog' AND deleted_at IS NULL ORDER BY created_at DESC").all();return json({data:(rows.results||[]).map(x=>({id:x.id,...parse(x.data_json),status:x.status}))});
  }
  if(method==="POST"&&user.portal==="rab"){
   const name=String(payload.name||payload.title||"").trim(),kind=String(payload.kind||"").trim();if(!name||!kind)return fail("Catalog item name and type are required.");
   const key=uid(),data={...payload,name,kind};await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,status,data_json,created_at,updated_at) VALUES(?,'agricultural_catalog',?,'active',?,?,?)").bind(key,user.id,JSON.stringify(data),now,now).run();return json({data:{id:key,...data,status:"active"}},201);
  }
  if(id&&method==="PATCH"&&user.portal==="rab"){
   const row=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain='agricultural_catalog'").bind(id).first();if(!row)return fail("Catalog item not found.",404);
   const data={...parse(row.data_json),...payload};await env.DB.prepare("UPDATE app_records SET data_json=?,status=?,updated_at=? WHERE id=?").bind(JSON.stringify(data),payload.status||row.status,now,id).run();return json({data:{id,...data}});
  }
  return fail("Unsupported catalog action.",405);
 }

 if(resource==="admin/reports"&&method==="GET"){
  if(!["rab","province","district","sector","farmer","customer","nsg"].includes(user.portal))return fail("This portal cannot export these reports.",403);
  const type=String(new URL(request.url).searchParams.get("type")||"production"),format=String(new URL(request.url).searchParams.get("format")||"json");
  let rows=[];
  if(type==="farmers"){
   const r=await env.DB.prepare("SELECT id,full_name,email,phone,province,district,sector,status,created_at FROM users WHERE portal='farmer' ORDER BY created_at DESC LIMIT 10000").all();rows=r.results||[];
  }else if(type==="production"){
   const r=await env.DB.prepare("SELECT p.id,p.farmer_id,p.name,p.unit_type,p.area,p.area_unit,p.status,p.created_at,u.full_name AS farmer,u.province,u.district,u.sector FROM production_units p JOIN users u ON u.id=p.farmer_id ORDER BY p.created_at DESC LIMIT 10000").all();rows=r.results||[];
  }else if(type==="marketplace"){
   const r=await env.DB.prepare("SELECT o.id,o.customer_id,o.farmer_id,o.status,o.total_amount,o.currency,o.created_at,c.full_name AS customer,f.full_name AS farmer,oi.title_snapshot AS product,oi.quantity,oi.unit_price,oi.line_total FROM orders o LEFT JOIN users c ON c.id=o.customer_id LEFT JOIN users f ON f.id=o.farmer_id LEFT JOIN order_items oi ON oi.order_id=o.id ORDER BY o.created_at DESC LIMIT 10000").all();rows=r.results||[];
  }else if(type==="veterinary"){
   const r=await env.DB.prepare("SELECT v.id,v.status,v.severity,v.province,v.district,v.sector,v.created_at,u.full_name AS farmer,v.data_json FROM veterinary_cases v JOIN users u ON u.id=v.farmer_id ORDER BY v.created_at DESC LIMIT 10000").all();rows=(r.results||[]).map(x=>({...x,...parse(x.data_json),data_json:undefined}));
  }else if(type==="prices"){
   const r=await env.DB.prepare("SELECT id,product_name,category,unit,price,currency,province,district,sector,effective_from,effective_to,status,created_by,approved_by,approved_at,created_at FROM official_prices ORDER BY created_at DESC LIMIT 10000").all();rows=r.results||[];
  }else if(type==="incidents"&&user.portal==="nsg"){
   const r=await env.DB.prepare("SELECT id,reporter_id,status,severity,created_at,updated_at,data_json FROM incidents ORDER BY created_at DESC LIMIT 10000").all();rows=(r.results||[]).map(x=>({...x,...parse(x.data_json),data_json:undefined}));
  }else return fail("Choose a supported report type for this portal.",400);
  rows=rows.filter(row=>user.portal==="rab"||user.portal==="nsg"||user.portal==="farmer"&&type==="production"&&row.farmer_id===user.id||user.portal==="farmer"&&type==="marketplace"&&(row.farmer_id===user.id||row.customer_id===user.id)||user.portal==="farmer"&&type==="veterinary"&&row.farmer_id===user.id||user.portal==="customer"&&type==="marketplace"&&row.customer_id===user.id||!["farmer","customer"].includes(user.portal)&&inScope(user,row));
  if(format==="csv"){
   const columns=[...new Set(rows.flatMap(row=>Object.keys(row)))];
   const cell=value=>{const text=Array.isArray(value)||value&&typeof value==="object"?JSON.stringify(value):String(value??"");return '"'+text.replace(/"/g,'""')+'"';};
   const csv=[columns.map(cell).join(","),...rows.map(row=>columns.map(key=>cell(row[key])).join(","))].join("\r\n");
   return new Response(csv,{status:200,headers:{"content-type":"text/csv; charset=utf-8","content-disposition":'attachment; filename="ahub-'+type+'-report.csv"',"cache-control":"no-store"}});
  }
  return json({data:rows,total:rows.length,reportType:type,generatedAt:now});
 }
 if(resource==="admin/programs"){
  if(method==="GET"){
   const rows=await env.DB.prepare("SELECT * FROM app_records WHERE domain='agricultural_programs' AND deleted_at IS NULL ORDER BY created_at DESC").all();return json({data:(rows.results||[]).filter(x=>inScope(user,{province:x.province,district:x.district,sector:x.sector})).map(x=>({id:x.id,...parse(x.data_json),status:x.status}))});
  }
  if(method==="POST"&&user.portal==="rab"){
   const title=String(payload.title||"").trim();if(!title)return fail("Program title is required.");
   const key=uid(),data={...payload,title};await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,'agricultural_programs',?,?,?,?, 'draft',?,?,?)").bind(key,user.id,String(payload.province||""),String(payload.district||""),String(payload.sector||""),JSON.stringify(data),now,now).run();return json({data:{id:key,...data,status:"draft"}},201);
  }
  if(id&&method==="PATCH"&&user.portal==="rab"){
   const row=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain='agricultural_programs'").bind(id).first();if(!row)return fail("Program not found.",404);
   const data={...parse(row.data_json),...payload},status=String(payload.status||row.status);if(!["draft","published","completed","cancelled"].includes(status))return fail("Invalid program status.");
   await env.DB.prepare("UPDATE app_records SET data_json=?,status=?,updated_at=? WHERE id=?").bind(JSON.stringify(data),status,now,id).run();
   if(status==="published"){const targets=await env.DB.prepare("SELECT id FROM users WHERE status='active' AND (?='' OR province=?) AND (?='' OR district=?) AND (?='' OR sector=?)").bind(row.province,row.province,row.district,row.district,row.sector,row.sector).all();for(const target of targets.results||[])await notify(env,target.id,"agricultural_program","New agricultural program",String(data.title||"A new program is available."),"/farmer/updates");}
   return json({data:{id,...data,status}});
  }
  return fail("Unsupported program action.",405);
 }
 return null;
}
