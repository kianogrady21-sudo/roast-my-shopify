import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import * as cheerio from 'cheerio'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

async function fetchStoreContent(url: string) {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    })
    if (!response.ok) throw new Error('Failed to fetch store')
    
    const html = await response.text()
    const $ = cheerio.load(html)
    $('script, style, noscript').remove()
    
    return {
      title: $('title').text().trim(),
      description: $('meta[name="description"]').attr('content') || '',
      h1s: $('h1').map((_, el) => $(el).text().trim()).get().slice(0, 5),
      productTitles: $('[class*="product"] h2, [class*="product"] h3, .product-title, .product-card__title').map((_, el) => $(el).text().trim()).get().slice(0, 10),
      hasReviews: $('[class*="review"], [class*="rating"], .yotpo, .stamped, .judge-me').length > 0,
      hasTrustBadges: $('[class*="trust"], [class*="badge"], [class*="secure"], [class*="guarantee"]').length > 0,
      hasLiveChat: $('[class*="chat"], .tidio, .intercom, .drift').length > 0,
      buttonTexts: $('button, .btn, [class*="button"]').map((_, el) => $(el).text().trim()).get().filter(t => t.length < 30).slice(0, 10),
      heroText: $('[class*="hero"], [class*="banner"], header').first().text().trim().slice(0, 500),
    }
  } catch (error: any) {
    throw new Error(`Failed to analyze store: ${error.message}`)
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()
    if (!url) return NextResponse.json({ error: 'URL required' }, { status: 400 })

    const storeContent = await fetchStoreContent(url)

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: 'You are a brutally honest e-commerce conversion expert. Roast Shopify stores. Respond only with valid JSON.' },
        { role: 'user', content: `Roast this Shopify/e-commerce store.

STORE INFO:
- Title: ${storeContent.title}
- Description: ${storeContent.description}
- Headlines: ${storeContent.h1s.join(', ')}
- Products visible: ${storeContent.productTitles.join(', ')}
- Has reviews: ${storeContent.hasReviews}
- Has trust badges: ${storeContent.hasTrustBadges}
- Has live chat: ${storeContent.hasLiveChat}
- Button texts: ${storeContent.buttonTexts.join(', ')}
- Hero text: ${storeContent.heroText}

Respond with ONLY valid JSON:
{
  "overallScore": <0-100>,
  "verdict": "<Funny verdict like 'AliExpress Energy' or 'Trust Issues' or 'Money Printer' or 'Dropship Detected'>",
  "roast": "<2-3 sentences of savage but constructive roasting>",
  "categories": [
    { "name": "Trust Signals", "score": <0-100>, "feedback": "<1-2 sentences about reviews, badges, etc>" },
    { "name": "Product Presentation", "score": <0-100>, "feedback": "<1-2 sentences>" },
    { "name": "Call to Actions", "score": <0-100>, "feedback": "<1-2 sentences>" },
    { "name": "Branding", "score": <0-100>, "feedback": "<1-2 sentences>" },
    { "name": "Scam Vibes", "score": <0-100>, "feedback": "<1-2 sentences - higher = more legit>" },
    { "name": "Would I Buy?", "score": <0-100>, "feedback": "<1-2 sentences>" }
  ]
}

Common e-commerce sins: no reviews, stock photos, generic copy, slow shipping, no contact info.` }
      ],
      temperature: 0.8,
      max_tokens: 1500,
    })

    const text = completion.choices[0]?.message?.content || ''
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim()
    return NextResponse.json(JSON.parse(cleaned))
  } catch (error: any) {
    console.error('Store roast error:', error)
    return NextResponse.json({ error: error.message || 'Failed to roast store' }, { status: 500 })
  }
}
