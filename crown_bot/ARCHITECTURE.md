# Architecture & Technical Decisions

## Tech Stack Rationale

### Node.js + ES Modules
- **Why:** Fast development, excellent Slack SDK support
- **Alternative considered:** Python - rejected for better real-time event handling in Node

### SQLite (better-sqlite3)
- **Why:** Simple, reliable, zero config, perfect for single-channel use
- **Alternative considered:** Postgres - overkill for this scale, adds complexity
- **Migration path:** If multi-channel needed, switch to Postgres

### Socket Mode (vs HTTP)
- **Why:** Simpler setup, no webhook URLs, works behind firewall
- **Tradeoff:** Always-on process (vs serverless)
- **Acceptable because:** Bot needs continuous analysis anyway

### OpenAI API (structured outputs)
- **Why:** Best reasoning quality for nuanced judgment
- **Cost:** ~$0.01-0.03 per analysis (2 LLM calls)
- **Alternative:** Local LLMs - rejected due to quality requirements

## Key Design Patterns

### Two-Stage LLM Analysis

```
Chunk → Signal Detection (heuristic) → Insight Judge (LLM #1) → Content Drafter (LLM #2)
```

**Why not one LLM call?**
- Separation of concerns: judgment vs creation
- Cost optimization: only draft if post-worthy
- Better prompts: specialized instructions per task

### Time-Based + Count-Based Chunking

```javascript
if (timeDiff > 15min || messageCount > 20) {
  createNewChunk()
}
```

**Why both?**
- Time-based: Captures natural conversation breaks
- Count-based: Prevents infinite chunks in rapid conversations
- Min 10 messages: Filters single-message "noise"

### Pre-LLM Signal Detection

**Why not send everything to LLM?**
- Cost: $0.01 per chunk × 50 chunks/day = $15/month wasted
- Speed: 200ms heuristic vs 2s LLM call
- Quality: Garbage in, garbage out

**Signals required:** 2+ of:
- Back-and-forth
- Opinionated statements
- Decision language
- Learning/insight language
- Disagreement

### Privacy-First Architecture

1. **Store minimal data:** Only text + metadata, no attachments
2. **Redact before LLM:** Patterns catch metrics, emails, URLs
3. **Risk flags:** LLM identifies what it missed
4. **Warning always:** Even if no flags detected

### Delivery Strategy

```
if (confidence >= 0.85) {
  sendImmediately()
} else if (confidence >= 0.5) {
  saveForDigest()
} else {
  discard()
}
```

**Reasoning:**
- High-confidence = actionable now
- Medium = batch review
- Low = noise reduction

## Performance Considerations

### Database Indexes

```sql
CREATE INDEX idx_messages_timestamp ON messages(timestamp);
CREATE INDEX idx_chunks_analyzed ON chunks(analyzed);
```

- Fast chunk creation from recent messages
- Quick lookup of unanalyzed chunks

### Message Batching

- Store messages as they arrive
- Analyze in 5-minute intervals (not per-message)
- Prevents rate limiting, reduces LLM calls

### Caching Opportunities (TODO)

Currently not implemented, but could add:
- User info cache (reduce Slack API calls)
- Ignored topics in-memory (reduce DB reads)

## Scalability Limits

### Current Design Supports:
- ✓ 1 channel
- ✓ 2-10 participants
- ✓ 100-500 messages/day
- ✓ 10-20 insights/day

### Would Need Refactoring For:
- ✗ Multiple channels (add channel loops)
- ✗ 1000+ messages/day (add job queue)
- ✗ Multiple teams (multi-tenant DB)
- ✗ Real-time requirements <1min (WebSocket push)

## Cost Analysis

### Monthly Operating Costs (Estimated)

**Hosting (Fly.io):**
- Basic VM: $5/month
- Persistent volume: $0.15/GB = ~$1/month
- **Total: ~$6/month**

**OpenAI API:**
- Average: 30 chunks analyzed/day
- Cost: $0.02 per chunk (2 LLM calls)
- Monthly: 30 × 30 × $0.02 = **~$18/month**

**Total: ~$24/month**

### Cost Optimization Opportunities:

1. **Use GPT-3.5 for drafting** (10x cheaper)
   - Keep GPT-4 for judgment (quality critical)
   - Save ~$10/month

2. **Stricter signal detection**
   - Require 3 signals instead of 2
   - Reduce LLM calls by ~40%

3. **Batch LLM calls**
   - Analyze multiple chunks in one call
   - Reduce API overhead

## Testing Strategy

### Unit Tests (TODO)
```
src/analysis/__tests__/
  - chunker.test.js
  - signal-detector.test.js
  - privacy-filter.test.js
```

### Integration Tests (TODO)
```
tests/integration/
  - message-flow.test.js
  - digest-delivery.test.js
```

### Manual Testing Checklist
- [ ] Message ingestion from Slack
- [ ] Chunk creation with 10+ messages
- [ ] Signal detection filtering
- [ ] LLM judgment accuracy
- [ ] Draft quality (LinkedIn + X)
- [ ] Privacy redaction
- [ ] Digest delivery timing
- [ ] Slash commands
- [ ] Pause/resume functionality

## Security Considerations

### Secrets Management
- Environment variables only
- No hardcoded tokens
- `.env` in `.gitignore`

### Data Privacy
- Messages stored locally (SQLite)
- Sent to OpenAI (review their DPA)
- No third-party analytics
- No logging of message content (only metadata)

### Slack Permissions (Minimal)
- `channels:history` - Required
- `channels:read` - Required
- `chat:write` - Required
- Nothing else

### OpenAI Data Handling
- Using standard API (not fine-tuning)
- No data retention for training (per OpenAI policy for API)
- Consider Azure OpenAI for enterprise (GDPR compliant)

## Future Enhancements (Out of Scope for MVP)

### Nice to Have:
- [ ] Web UI for reviewing suggestions
- [ ] Analytics dashboard (suggestions accepted %)
- [ ] A/B testing different prompts
- [ ] Custom tone/voice training
- [ ] Image generation for posts
- [ ] Auto-save drafts to Notion/Google Docs

### Would Change Product:
- [ ] Auto-posting (explicitly rejected)
- [ ] Multi-channel support (scope creep)
- [ ] Engagement tracking (not the goal)
- [ ] Team collaboration features (different product)

## Monitoring & Debugging

### Logs to Watch:
```
📝 Saved message from user...
🔍 Starting chunk analysis...
📦 Created chunk X with Y messages
✓ Chunk passed signal detection
🧠 Judgment: post_worthy=true, confidence=0.X
✍️  Drafting content...
🚀 High confidence - sending immediately
```

### Key Metrics:
- Messages ingested / day
- Chunks created / day
- Chunks analyzed / day
- Post-worthy insights / day
- Delivery rate (immediate vs digest)

### Error Patterns:
- Repeated "Error in insight judgment" = OpenAI API issue
- No chunks created = Message ingestion broken
- No signal detection passes = Too strict filters

## Known Limitations

1. **Single language (English)**
   - Prompts optimized for English
   - Signal detection uses English patterns

2. **No thread support**
   - Treats all messages as flat
   - Could miss context in threads

3. **No attachment analysis**
   - Ignores images, files, code snippets
   - Could add OCR/code analysis later

4. **Synchronous LLM calls**
   - Blocks on OpenAI API
   - Could add job queue for scale

5. **No feedback loop**
   - Doesn't learn if suggestions were used
   - Could add thumbs up/down

## Deployment Checklist

- [ ] Set all environment variables
- [ ] Initialize database (`npm run db:init`)
- [ ] Invite bot to Slack channel
- [ ] Register slash commands in Slack
- [ ] Test with sample conversation
- [ ] Verify digest timing
- [ ] Monitor first 24h for errors
- [ ] Adjust confidence thresholds if needed

---

**Last Updated:** January 29, 2026  
**Version:** 1.0.0 (MVP)
