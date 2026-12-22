const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const fail=(message,status=400)=>json({message},status);
const stamp=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
const parse=s=>{try{return JSON.parse(s||"{}")}catch{return {}}};
const roles={farmer:["farmer"],customer:["customer"],sector:["sector"],district:["district"],province:["province"],rab:["rab"],nsg:["nsg"]};
const officer=["sector","district","province","rab"];
function scope(user){if(user.portal==="rab"||user.portal==="nsg")return {};if(user.portal==="province")return {province:user.province};if(user.portal==="district")return {province:user.province,district:user.district};if(user.portal==="sector")return {province:user.province,district:user.district,sector:user.sector};return {owner_id:user.id};}
function inScope(user,row){if(user.portal==="nsg"||user.portal==="rab")return true;if(user.portal==="farmer"||user.portal==="customer")return row.owner_id===user.id||row.farmer_id===user.id||row.customer_id===user.id;return ["province","district","sector"].every(k=>!user[k]||String(user[k])===String(row[k]||""));}
const routes=[
 [/^\/api\/(production-units)(?:\/([^/]+))?(?:\/(activities|crop-monitoring|livestock-health|livestock-population|harvest|animal-production|expenses))?$/,"production_units",["farmer"]],
 [/^\/api\/operations\/(plots|products|orders|favorites|issues|vet-visits|problems|visits|tasks|announcements|notifications|assistant|weather|dashboard|guides)(?:\/([^/]+))?(?:\/(activities|messages|status|arrangement|soldout|read|unread|publish|archive|acknowledge|seen|acks|complete|snooze|review|history|generate))?$/,"operations",["farmer","customer","sector","district","province","rab"]],
 [/^\/api\/(veterinary\/cases|audit-events)(?:\/([^/]+))?$/,"governance",["farmer","sector","district","province","rab","nsg"]],
 [/^\/api\/sector\/(overview|farmers|crop-plots|livestock-units|inspections|reports)(?:\/([^/]+))?(?:\/(.*))?$/,"sector",["sector","district","province","rab","farmer"]],
 [/^\/api\/learning\/(courses|assignments|notifications|submissions|exams|attempts|practice-reports|review-queue)(?:\/([^/]+))?(?:\/(.*))?$/,"learning",["farmer","sector","rab"]],
 [/^\/api\/nsg\/(overview|users|events|incidents|audit-logs|sessions|alerts|policies|authentication|system-health|backups|reports)(?:\/([^/]+))?(?:\/(.*))?$/,"nsg",["nsg"]],
 [/^\/api\/workflows\/(market\/demand|contacts|conversations|veterinary\/cases|veterinary\/visits|prices|audit\/events)(?:\/([^/]+))?(?:\/(.*))?$/,"workflows",["farmer","customer","sector","district","province","rab","nsg"]]
];
const domainMap={plots:"plots",products:"products",orders:"orders",favorites:"favorites",issues:"issues","vet-visits":"vet_visits",problems:"problems",visits:"visits",tasks:"field_tasks",announcements:"announcements",notifications:"notifications",assistant:"assistant_turns",courses:"learning_courses",assignments:"learning_assignments",submissions:"learning_submissions",exams:"learning_exams",attempts:"learning_attempts","practice-reports":"practice_reports",incidents:"incidents",alerts:"security_alerts",policies:"security_policies",backups:"security_backups",conversations:"conversations",contacts:"users",prices:"official_prices","market/demand":"demand_requests","veterinary/cases":"veterinary_cases","veterinary/visits":"vet_visit_requests","audit/events":"audit_logs"};
function dataObject(body){return body&&typeof body==="object"&&!Array.isArray(body)?body:{}}
export async function handleData(request,env,user,path){
 const url=new URL(request.url),method=request.method;
 const match=routes.map(([re,group,allowed])=>({m:path.match(re),group,allowed})).find(x=>x.m);
 if(!match)return null;
 if(!match.allowed.includes(user.portal))return fail("This portal cannot access this resource.",403);
 const [,resource,id,action]=match.m;
 const key=resource.replaceAll("-","_");
 const domain=domainMap[resource]||domainMap[key]||key;
 const body=method==="GET"?{}:await request.json().catch(()=>({}));
 const payload=dataObject(body);

 if(match.group==="production_units"){
  if(user.portal!=="farmer")return fail("Only farmer accounts can manage their production units.",403);
  const unitId=id||null;
  const unit=unitId?await env.DB.prepare("SELECT * FROM production_units WHERE id=? AND farmer_id=?").bind(unitId,user.id).first():null;
  if(unitId&&!unit)return fail("Production unit not found.",404);
  if(!unitId){
   if(method==="GET"){
    const rows=await env.DB.prepare("SELECT * FROM production_units WHERE farmer_id=? ORDER BY created_at DESC").bind(user.id).all();
    return json({data:(rows.results||[]).map(x=>({...x,location:parse(x.location_json),metadata:parse(x.metadata_json)}))});
   }
   if(method==="POST"){
    if(!payload.name||!payload.unitType)return fail("Production unit name and type are required.");
    const unitKey=uid(),time=stamp();
    await env.DB.prepare("INSERT INTO production_units(id,farmer_id,name,unit_type,area,area_unit,location_json,status,metadata_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
     .bind(unitKey,user.id,String(payload.name).trim(),String(payload.unitType),Number(payload.area)||null,payload.areaUnit||null,JSON.stringify(payload.location||{}),payload.status||"active",JSON.stringify(payload.metadata||{}),time,time).run();
    return json({data:{id:unitKey,farmerId:user.id,...payload,status:payload.status||"active",createdAt:time}},201);
   }
  }
  if(unitId&&!action){
   if(method==="GET")return json({data:{...unit,location:parse(unit.location_json),metadata:parse(unit.metadata_json)}});
   if(method==="PATCH"||method==="PUT"){
    const next={...parse(unit.metadata_json),...(payload.metadata||{})};
    await env.DB.prepare("UPDATE production_units SET name=?,unit_type=?,area=?,area_unit=?,location_json=?,status=?,metadata_json=?,updated_at=? WHERE id=? AND farmer_id=?")
     .bind(payload.name??unit.name,payload.unitType??unit.unit_type,payload.area===undefined?unit.area:(Number(payload.area)||null),payload.areaUnit??unit.area_unit,JSON.stringify(payload.location??parse(unit.location_json)),payload.status??unit.status,JSON.stringify(next),stamp(),unitId,user.id).run();
    const fresh=await env.DB.prepare("SELECT * FROM production_units WHERE id=?").bind(unitId).first();return json({data:{...fresh,location:parse(fresh.location_json),metadata:parse(fresh.metadata_json)}});
   }
   if(method==="DELETE"){await env.DB.prepare("DELETE FROM production_units WHERE id=? AND farmer_id=?").bind(unitId,user.id).run();return json({deleted:true,id:unitId});}
  }
  if(unitId&&action){
   if(action==="crop-monitoring"){
    if(method==="GET"){const rows=await env.DB.prepare("SELECT * FROM crops WHERE production_unit_id=? ORDER BY planted_at DESC").bind(unitId).all();return json({data:(rows.results||[]).map(x=>({...x,metadata:parse(x.metadata_json)}))});}
    if(method==="POST"){if(!payload.cropType)return fail("Crop type is required.");const key=uid();await env.DB.prepare("INSERT INTO crops(id,production_unit_id,crop_type,variety,planted_at,expected_harvest_at,quantity,unit,status,metadata_json) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(key,unitId,payload.cropType,payload.variety||null,payload.plantedAt||null,payload.expectedHarvestAt||null,Number(payload.quantity)||null,payload.unit||null,payload.status||"growing",JSON.stringify(payload)).run();return json({data:{id:key,productionUnitId:unitId,...payload}},201);}
   }
   if(action==="livestock-population"){
    if(method==="GET"){const rows=await env.DB.prepare("SELECT * FROM livestock WHERE production_unit_id=? ORDER BY acquired_at DESC").bind(unitId).all();return json({data:(rows.results||[]).map(x=>({...x,metadata:parse(x.metadata_json)}))});}
    if(method==="POST"){if(!payload.species)return fail("Livestock species is required.");const key=uid();await env.DB.prepare("INSERT INTO livestock(id,production_unit_id,species,breed,quantity,health_status,acquired_at,metadata_json) VALUES(?,?,?,?,?,?,?,?)").bind(key,unitId,payload.species,payload.breed||null,Math.max(1,Number(payload.quantity)||1),payload.healthStatus||"healthy",payload.acquiredAt||null,JSON.stringify(payload)).run();return json({data:{id:key,productionUnitId:unitId,...payload}},201);}
   }
   const valid=["activities","livestock-health","harvest","animal-production","expenses"];
   if(valid.includes(action)){
    if(method==="GET"){const rows=await env.DB.prepare("SELECT * FROM plot_activities WHERE plot_id=? AND farmer_id=? ORDER BY occurred_at DESC LIMIT 200").bind(unitId,user.id).all();return json({data:(rows.results||[]).filter(x=>parse(x.data_json).kind===action||action==="activities").map(x=>({...x,...parse(x.data_json)}))});}
    if(method==="POST"){const key=uid(),time=payload.occurredAt||stamp();await env.DB.prepare("INSERT INTO plot_activities(id,plot_id,farmer_id,data_json,occurred_at) VALUES(?,?,?,?,?)").bind(key,unitId,user.id,JSON.stringify({...payload,kind:action}),time).run();return json({data:{id:key,plotId:unitId,...payload,kind:action,occurredAt:time}},201);}
   }
  }
  return fail("Unsupported production unit operation.",405);
 }

 if(match.group==="operations"&&resource==="weather"&&method==="GET"){
  const location=[user.sector,user.district,user.province].filter(Boolean).join(", ");
  if(!env.WEATHER_API_KEY)return json({message:"Weather service is not configured.",location,configured:false},503);
  const resp=await fetch("https://api.openweathermap.org/data/2.5/weather?q="+encodeURIComponent(location||"Kigali,RW")+"&appid="+env.WEATHER_API_KEY+"&units=metric");
  return new Response(await resp.text(),{status:resp.status,headers:{"content-type":"application/json"}});
 }
 if(match.group==="operations"&&resource==="assistant"){
  if(method==="GET"&&action==="history"){
   const rows=await env.DB.prepare("SELECT id,role,content,conversation_id,created_at AS createdAt FROM assistant_turns WHERE user_id=? ORDER BY created_at ASC LIMIT 200").bind(user.id).all();
   return json(rows.results||[]);
  }
  if(method==="DELETE"&&action==="history"){await env.DB.prepare("DELETE FROM assistant_turns WHERE user_id=?").bind(user.id).run();return json({deleted:true});}
  if(method==="POST"&&!action){
   const prompt=String(payload.message||payload.prompt||"").trim();if(!prompt)return fail("Message is required.");
   if(!env.AI)return fail("Workers AI binding is not configured.",503);
   const conversationId=String(payload.conversationId||uid());
   await env.DB.prepare("INSERT INTO assistant_turns(id,user_id,role,content,conversation_id) VALUES(?,?,'user',?,?)").bind(uid(),user.id,prompt,conversationId).run();
   const history=await env.DB.prepare("SELECT role,content FROM assistant_turns WHERE user_id=? AND conversation_id=? ORDER BY created_at DESC LIMIT 12").bind(user.id,conversationId).all();
   const messages=(history.results||[]).reverse().map(x=>({role:x.role,content:x.content}));
   const answer=await env.AI.run(env.AI_MODEL||"@cf/meta/llama-3.1-8b-instruct",{messages:[{role:"system",content:"You are AHub, an agriculture education and farm-management assistant. Give practical, safe, Rwanda-relevant guidance. Do not invent official prices, weather or veterinary diagnoses. Recommend a qualified veterinary officer for animal illness and emergencies."},...messages]});
   const text=answer.response||answer.result?.response||"I could not generate a response.";
   await env.DB.prepare("INSERT INTO assistant_turns(id,user_id,role,content,conversation_id) VALUES(?,?,'assistant',?,?)").bind(uid(),user.id,text,conversationId).run();
   return json({message:text,reply:text,conversationId});
  }
 }
 if(match.group==="nsg"&&resource==="overview"&&method==="GET"){
  const [users,cases,incidents,sessions]=await Promise.all([
   env.DB.prepare("SELECT COUNT(*) n FROM users").first(),
   env.DB.prepare("SELECT COUNT(*) n FROM veterinary_cases").first(),
   env.DB.prepare("SELECT COUNT(*) n FROM incidents WHERE status!='resolved'").first(),
   env.DB.prepare("SELECT COUNT(*) n FROM sessions WHERE status='active' AND expires_at>?").bind(stamp()).first()
  ]);
  return json({users:users?.n||0,openCases:cases?.n||0,openIncidents:incidents?.n||0,activeSessions:sessions?.n||0});
 }
 if(match.group==="nsg"&&resource==="users"){
  if(method==="GET"){const rows=await env.DB.prepare("SELECT id,full_name AS fullName,email,phone,portal,role,status,region_scope AS regionScope,province,district,sector,created_at AS createdAt FROM users ORDER BY created_at DESC LIMIT 500").all();return json({data:rows.results||[]});}
  if(method==="PATCH"&&id&&action==="status"){
   const status=String(payload.status||"");if(!["active","suspended","rejected"].includes(status))return fail("Invalid account status.");
   await env.DB.prepare("UPDATE users SET status=?,token_version=token_version+1,updated_at=? WHERE id=?").bind(status,stamp(),id).run();
   if(status!=="active")await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE user_id=? AND status='active'").bind(stamp(),id).run();
   return json({id,status});
  }
 }
 if(match.group==="nsg"&&resource==="sessions"){
  if(method==="GET"){const rows=await env.DB.prepare("SELECT s.id AS sessionId,s.user_id AS userId,s.status,s.expires_at AS expiresAt,u.email,u.full_name AS fullName,u.portal FROM sessions s JOIN users u ON u.id=s.user_id ORDER BY s.created_at DESC LIMIT 500").all();return json({data:rows.results||[]});}
  if(method==="POST"&&id&&action==="revoke"){await env.DB.prepare("UPDATE sessions SET status='revoked',revoked_at=? WHERE id=?").bind(stamp(),id).run();return json({revoked:true});}
 }
 if(match.group==="nsg"&&resource==="audit-logs"&&method==="GET"){
  const rows=await env.DB.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500").all();return json({data:rows.results||[]});
 }
 if((match.group==="governance"||match.group==="workflows")&&resource==="veterinary/cases"){
  if(method==="GET"&&!id){
   const sql=user.portal==="farmer"?"SELECT * FROM veterinary_cases WHERE farmer_id=? ORDER BY created_at DESC LIMIT 100":"SELECT * FROM veterinary_cases WHERE (?='rab' OR (?='province' AND province=?) OR (?='district' AND province=? AND district=?) OR (?='sector' AND province=? AND district=? AND sector=?)) ORDER BY created_at DESC LIMIT 200";
   const stmt=user.portal==="farmer"?env.DB.prepare(sql).bind(user.id):env.DB.prepare(sql).bind(user.portal,user.portal,user.province,user.portal,user.province,user.district,user.portal,user.province,user.district,user.sector);
   const rows=await stmt.all();return json({data:(rows.results||[]).map(x=>({...x,...parse(x.data_json)}))});
  }
  if(method==="POST"&&!id){
   if(user.portal!=="farmer")return fail("Only farmers can open a veterinary case.",403);
   if(!payload.title||!payload.description)return fail("Title and description are required.");
   const caseId=uid(),time=stamp();
   await env.DB.prepare("INSERT INTO veterinary_cases(id,farmer_id,production_unit_id,province,district,sector,status,severity,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,'open',?,?,?,?)")
    .bind(caseId,user.id,payload.productionUnitId||null,user.province||"",user.district||"",user.sector||"",payload.severity||"normal",JSON.stringify({...payload,history:[{action:"created",actorId:user.id,at:time}]}),time,time).run();
   return json({data:{id:caseId,...payload,status:"open",farmerId:user.id}},201);
  }
  if(method==="PATCH"&&id){
   if(!officer.includes(user.portal))return fail("Only veterinary officers can update cases.",403);
   const current=await env.DB.prepare("SELECT * FROM veterinary_cases WHERE id=?").bind(id).first();
   if(!current||!inScope(user,current))return fail("Case not found.",404);
   const data=parse(current.data_json),next={...data,...payload,history:[...(data.history||[]),{action:"updated",actorId:user.id,at:stamp(),note:payload.note||""}]};
   await env.DB.prepare("UPDATE veterinary_cases SET status=?,assigned_officer_id=?,data_json=?,updated_at=? WHERE id=?").bind(payload.status||current.status,payload.assignedOfficerId||current.assigned_officer_id,JSON.stringify(next),stamp(),id).run();
   return json({data:{...current,...next,status:payload.status||current.status}});
  }
 }
 if(match.group==="learning"&&resource==="courses"&&method==="GET"&&!id){
  const rows=await env.DB.prepare("SELECT * FROM learning_courses WHERE status='published' OR owner_id=? ORDER BY created_at DESC").bind(user.id).all();
  return json({data:(rows.results||[]).map(x=>({...x,...parse(x.data_json)}))});
 }
 if(match.group==="learning"&&resource==="courses"&&method==="POST"){
  if(user.portal!=="sector")return fail("Only sector officers can create courses.",403);
  const courseId=uid(),time=stamp();await env.DB.prepare("INSERT INTO learning_courses(id,owner_id,owner_sector_id,title,code,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,'draft',?,?,?)")
   .bind(courseId,user.id,user.sector||user.region_scope,payload.title||"Untitled course",payload.code||courseId,JSON.stringify(payload),time,time).run();
  return json({data:{id:courseId,...payload,status:"draft"}},201);
 }
 if(method==="GET"){
  if(domain==="products"){
   const rows=await env.DB.prepare("SELECT p.*,u.full_name AS farmer_name,u.sector,u.district FROM products p JOIN users u ON u.id=p.farmer_id WHERE p.status IN ('active','available') ORDER BY p.created_at DESC LIMIT 200").all();return json({data:rows.results||[]});
  }
  if(domain==="orders"){
   const rows=user.portal==="farmer"?await env.DB.prepare("SELECT * FROM orders WHERE farmer_id=? ORDER BY created_at DESC").bind(user.id).all():await env.DB.prepare("SELECT * FROM orders WHERE customer_id=? ORDER BY created_at DESC").bind(user.id).all();return json({data:rows.results||[]});
  }
  if(domain==="notifications"){
   const rows=await env.DB.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100").bind(user.id).all();return json({data:rows.results||[]});
  }
 }
 const table=match.group==="sector"?"sector_"+resource:domain;
 const safeTables=new Set(["plots","products","orders","favorites","issues","vet_visits","problems","visits","field_tasks","announcements","notifications","assistant_turns","learning_courses","learning_assignments","learning_submissions","learning_exams","learning_attempts","practice_reports","incidents","security_alerts","security_policies","security_backups","conversations","official_prices","demand_requests","veterinary_cases","vet_visit_requests","production_units","sector_overview","sector_farmers","sector_crop_plots","sector_livestock_units","sector_inspections","sector_reports"]);
 if(!safeTables.has(table))return fail("This AHub service is not available in the current migration.",503);
 const recordId=id||uid();
 if(method==="GET"){
  if(id){
   const row=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain=? AND deleted_at IS NULL").bind(id,table).first();
   if(!row||!inScope(user,row))return fail("Record not found.",404);
   return json({data:{id:row.id,...parse(row.data_json),status:row.status,createdAt:row.created_at,updatedAt:row.updated_at}});
  }
  const rows=await env.DB.prepare("SELECT * FROM app_records WHERE domain=? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 200").bind(table).all();
  return json({data:(rows.results||[]).filter(x=>inScope(user,x)).map(x=>({id:x.id,...parse(x.data_json),status:x.status,createdAt:x.created_at,updatedAt:x.updated_at}))});
 }
 if(method==="POST"){
  const time=stamp(),owner=user.id;
  const row={...payload,ownerId:owner,createdAt:time};
  await env.DB.prepare("INSERT INTO app_records(id,domain,owner_id,region_scope,province,district,sector,status,data_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
   .bind(recordId,table,owner,user.region_scope||"",user.province||"",user.district||"",user.sector||"",payload.status||"active",JSON.stringify(row),time,time).run();
  await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,?,?,?,?,?)").bind(uid(),table,recordId,user.id,"created","{}").run();
  return json({data:{id:recordId,...row}},201);
 }
 if(method==="PATCH"||method==="PUT"){
  const current=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain=? AND deleted_at IS NULL").bind(recordId,table).first();
  if(!current||!inScope(user,current))return fail("Record not found.",404);
  if(user.portal==="farmer"&&current.owner_id!==user.id)return fail("You can only update your own records.",403);
  const next={...parse(current.data_json),...payload,updatedAt:stamp()};
  await env.DB.prepare("UPDATE app_records SET data_json=?,status=?,updated_at=? WHERE id=?").bind(JSON.stringify(next),next.status||current.status,stamp(),recordId).run();
  await env.DB.prepare("INSERT INTO app_events(id,domain,record_id,actor_id,action,data_json) VALUES(?,?,?,?,?,?)").bind(uid(),table,recordId,user.id,"updated",JSON.stringify(payload)).run();
  return json({data:{id:recordId,...next}});
 }
 if(method==="DELETE"){
  const current=await env.DB.prepare("SELECT * FROM app_records WHERE id=? AND domain=? AND deleted_at IS NULL").bind(recordId,table).first();
  if(!current||!inScope(user,current))return fail("Record not found.",404);
  if(user.portal==="farmer"&&current.owner_id!==user.id)return fail("You can only delete your own records.",403);
  await env.DB.prepare("UPDATE app_records SET deleted_at=?,updated_at=? WHERE id=?").bind(stamp(),stamp(),recordId).run();
  return json({deleted:true,id:recordId});
 }
 return fail("Method not supported.",405);
}
