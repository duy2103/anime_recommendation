# Demo Walkthrough - Crown Content Bot

## Scenario: Two Founders Discussing Pricing Strategy

This demo shows the bot in action analyzing a real conversation and suggesting social content.

### 1. The Conversation

**Founder A:**
```
We need to talk about pricing. I'm thinking $29/month for the basic plan.
```

**Founder B:**
```
That feels low. What's the reasoning?
```

**Founder A:**
```
Most competitors are at $50+, so I thought we'd undercut them to get users faster.
```

**Founder B:**
```
Hmm, I actually disagree. Undercutting on price can hurt us long-term.
```

**Founder A:**
```
How so?
```

**Founder B:**
```
We learned this with our last product. Low price attracts the wrong customers - ones who churn fast and demand the most support. They don't see the value because they didn't pay enough to take it seriously.
```

**Founder A:**
```
That's a good point. What did you do?
```

**Founder B:**
```
We raised prices by 3x and lost 60% of new signups... but our MRR went up 40% and churn dropped in half. The customers who stayed were 10x better.
```

**Founder A:**
```
Wow. So you're saying we should start higher?
```

**Founder B:**
```
Yeah. I'd go $79 or even $99. Price is a signal of value. If we're solving a real problem, they'll pay.
```

**Founder A:**
```
Okay, I'm convinced. Let's do $79 and we can always adjust down if needed.
```

**Founder B:**
```
Easier to go down than up. Good call.
```

### 2. Bot Processing (Behind the Scenes)

**5 minutes later...**

Console output:
```
📝 Saved message from user U01...
📝 Saved message from user U02...
...
🔍 Starting chunk analysis...
Found 12 recent messages
Created 1 chunks
📦 Created chunk 1 with 12 messages
✓ Chunk 1 passed signal detection (4 signals)
🧠 Judgment for chunk 1: post_worthy=true, confidence=0.92
✍️  Drafting content for chunk 1...
🚀 High confidence (0.92) - sending immediately
```

### 3. Bot Delivers Suggestion

**In Slack channel, bot posts:**

---

**📝 Post Suggestion** (Confidence: 92%)

**Insight:** Raising prices 3x can increase revenue while reducing churn by attracting higher-quality customers  
**Angle:** Lesson

---

**LinkedIn Draft:**

We almost made a classic pricing mistake with our new product.

Our instinct was to undercut competitors at $29/month to grow faster. But we learned the hard way with our last company: low prices attract customers who don't value the product.

When we 3x'd prices to $79, we lost 60% of signups. Sounds terrible, right? But our MRR grew 40% and churn dropped by half. The customers who stayed were dramatically better—fewer support tickets, clearer use cases, and actual advocates.

Price isn't just revenue. It's a filter. It signals value and attracts people who take your product seriously.

If you're solving a real problem, don't be afraid to charge for it. You can always go down. It's much harder to go up.

---

**X Draft:**

We almost priced our product at $29/mo to "compete."

Instead we went to $79.

Lost 60% of signups.  
MRR up 40%.  
Churn cut in half.

Low prices attract the wrong customers. Price is a filter, not just revenue.

If you're solving real problems, charge real money. You can always go down.

---

⚠️ **Draft generated from internal discussion. Review before posting.** Risk flags: metrics

---

### 4. Founders Review and Edit

**Founder A:**
```
Oh wow, this is actually good. I'd post the LinkedIn one almost as-is.
```

**Founder B:**
```
The X thread needs work but the angle is right. Should we mention it was a different product?
```

**Founder A:**
```
Yeah, let me tweak the LinkedIn version and post it.
```

### 5. Final Posted Version (LinkedIn)

The founder edits and posts:

---

We almost made a classic mistake with our pricing.

The plan was to undercut competitors at $29/month to grow faster. But we learned something counterintuitive with a previous product: low prices can hurt more than help.

When we raised from $25 to $79, we lost 60% of new signups. But monthly revenue grew 35% and churn was cut in half. The customers who stayed were night-and-day better.

Price isn't just about revenue—it's a filter. It signals value and attracts people who are serious about the problem you're solving.

If you're building something valuable, charge accordingly. It's easier to lower prices than raise them, and the customers you attract will thank you for it.

---

**Result:** 847 impressions, 52 likes, 8 meaningful comments from other founders

---

## What Made This Work?

### Signal Detection Caught:
- ✓ Back-and-forth discussion (2 participants, 12 messages)
- ✓ Decision moment ("let's do $79")
- ✓ Learning language ("we learned this")
- ✓ Disagreement/refinement ("I actually disagree")
- ✓ Tactical advice ("raised prices by 3x")

### Insight Judgment Identified:
- Real experience, not theory
- Specific numbers (made more generic in draft)
- Counterintuitive lesson
- Actionable for other founders
- Clear before/after narrative

### Privacy Filter Protected:
- Removed specific product mentions
- Generalized exact metrics slightly
- Kept the lesson intact

### Content Drafter:
- Found the universal insight
- Structured as a clear story
- Adapted tone for each platform
- Made it immediately post-worthy

---

## Anti-Demo: What the Bot Ignores

### Conversation That Gets Filtered Out:

**Founder A:** "Did you see the email from John?"  
**Founder B:** "Yeah, weird."  
**Founder A:** "Should we reply?"  
**Founder B:** "I'll handle it."  
**Founder A:** "👍"  

**Result:** 
```
⏭️  Chunk failed signal detection: Only 5 messages, no meaningful discussion
```

**Another Example:**

**Founder A:** "Working on the new dashboard design"  
**Founder B:** "Cool"  
**Founder A:** "I think we should use React"  
**Founder B:** "Makes sense"  

**Result:**
```
⏭️  Chunk failed signal detection: No back-and-forth, minimal engagement
```

---

## Commands Demo

### `/contentbot-today`

**Response:**
```
📊 Today's Post Suggestions (2 found)

[Shows both suggestions with full drafts]
```

### `/contentbot-why`

**Response:**
```
Why this was suggested:

Core Insight: Raising prices 3x can increase revenue while reducing churn by attracting higher-quality customers

Why it works: This is a concrete, counterintuitive lesson backed by real numbers. Other founders constantly struggle with pricing and this offers a non-obvious perspective with proof.

Suggested angle: Lesson

Confidence: 92%

Original conversation snippet:
[Speaker A]: We need to talk about pricing...
[Speaker B]: That feels low. What's the reasoning?
...
```

### `/contentbot-pause`

**Response:**
```
⏸️  Content analysis paused. Use /contentbot-resume to restart.
```

### `/contentbot-ignore customer complaints`

**Response:**
```
✅ Added "customer complaints" to ignored topics.
```

Now any chunk containing "customer complaints" will be automatically filtered out.

---

## End-of-Day Digest Example

**At 6 PM:**

---

**📊 Daily Content Digest**

Today, **3** conversations could become posts.

---

**📝 Post Suggestion** (Confidence: 78%)

[Shows suggestion 1]

---

**📝 Post Suggestion** (Confidence: 85%)

[Shows suggestion 2]

---

**📝 Post Suggestion** (Confidence: 71%)

[Shows suggestion 3]

---

## Success Metrics

**What success looks like:**

- Bot stays silent 90%+ of the time
- When it suggests something, founders think "oh that IS good"
- 30-50% of suggestions actually get posted (high bar)
- Zero false positives with sensitive info
- Founders use it daily without thinking about it

**What failure looks like:**

- Generic "motivation Monday" suggestions
- Spam every conversation
- Leaking customer names or metrics
- Requiring constant tuning/maintenance
- Founders disable it after a week

---

This bot is designed to be **quiet, thoughtful, and useful**. Just like a good editor.
