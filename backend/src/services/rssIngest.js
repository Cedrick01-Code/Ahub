import fetch from 'node-fetch';
import { parseStringPromise } from 'xml2js';
import { Announcement } from '../models/Operations.js';
import User from '../models/User.js';

// RSS feed URLs configurable via environment variables
const RSS_SOURCES = [
  {
    name: 'RAB News',
    url: process.env.RAB_RSS_URL || 'https://www.rab.gov.rw/rss.xml',
    sourceLabel: 'RAB',
    level: 'national'
  },
  {
    name: 'MINAGRI News',
    url: process.env.MINAGRI_RSS_URL || 'https://www.minagri.gov.rw/rss.xml',
    sourceLabel: 'MINAGRI',
    level: 'national'
  }
].filter(s => s.url); // Allow disabling by not setting the env var

async function fetchRSS(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'AHub/1.0 (+https://ahub.rw)'
    },
    timeout: 10000
  });
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  return response.text();
}

function extractText(item, field) {
  const value = item[field];
  if (!value) return '';
  if (Array.isArray(value)) return value[0] || '';
  return value;
}

function extractLink(item) {
  const link = item.link;
  if (!link) return '';
  if (Array.isArray(link)) return link[0] || '';
  if (typeof link === 'object' && link['_']) return link['_'];
  return link;
}

async function parseRSSFeed(xml, source) {
  const parsed = await parseStringPromise(xml, { explicitArray: false });
  const items = parsed.rss?.channel?.item || parsed.feed?.entry || [];
  const itemArray = Array.isArray(items) ? items : [items];
  
  const announcements = [];
  
  for (const item of itemArray) {
    const title = extractText(item, 'title');
    const description = extractText(item, 'description') || extractText(item, 'summary') || extractText(item, 'content');
    const link = extractLink(item);
    const pubDate = item.pubDate ? new Date(item.pubDate) : 
                   item.published ? new Date(item.published) :
                   item.updated ? new Date(item.updated) : new Date();
    
    if (!title?.trim() || !description?.trim()) continue;
    
    // Clean HTML from description
    const cleanBody = description
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"')
      .trim();
    
    if (cleanBody.length < 20) continue;
    
    announcements.push({
      title: title.trim(),
      body: cleanBody,
      sourceUrl: link,
      sourceLabel: source.sourceLabel,
      level: source.level,
      publishAt: pubDate
    });
  }
  
  return announcements;
}

async function ingestRSSFeeds() {
  const results = { created: 0, skipped: 0, errors: [] };
  
  for (const source of RSS_SOURCES) {
    try {
      console.log(`Fetching RSS from ${source.name}...`);
      const xml = await fetchRSS(source.url);
      const announcements = await parseRSSFeed(xml, source);
      
      // Find RAB admin user for authorship
      const rabAdmin = await User.findOne({ portal: 'rab', status: 'active' }).select('_id').lean();
      if (!rabAdmin) {
        results.errors.push(`No RAB admin user found for ${source.name}`);
        continue;
      }
      
      for (const ann of announcements) {
        try {
          // Check if already exists (by sourceUrl)
          const exists = await Announcement.findOne({ sourceUrl: ann.sourceUrl });
          if (exists) {
            results.skipped++;
            continue;
          }
          
          await Announcement.create({
            authorId: rabAdmin._id,
            title: ann.title,
            body: ann.body,
            level: ann.level,
            status: 'pending_approval',
            priority: 'normal',
            sourceUrl: ann.sourceUrl,
            sourceLabel: ann.sourceLabel,
            publishAt: ann.publishAt
          });
          
          results.created++;
        } catch (error) {
          results.errors.push(`Failed to create announcement from ${source.name}: ${error.message}`);
        }
      }
    } catch (error) {
      results.errors.push(`Failed to fetch ${source.name}: ${error.message}`);
    }
  }
  
  return results;
}

// Run daily at 6 AM
const DAILY_CRON = '0 6 * * *';

export { ingestRSSFeeds, RSS_SOURCES, DAILY_CRON };