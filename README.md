# n8n-nodes-pipfeed

The official [PipFeed](https://pipfeed.com) node for [n8n](https://n8n.io): an article URL goes in; clean text, Markdown, a summary and sentiment come out.

A real reply from the node in n8n 2.50.20, long values cut:

```json
{
  "url": "https://blog.github.com/open-source/git/highlights-from-git-2-98/",
  "title": "Highlights from Git 2.98",
  "author": "Elijah Newren",
  "siteName": "The GitHub Blog",
  "date": "2026-12-21T17:30:16.000Z",
  "length": 16993,
  "summary": [
    "The open source Git project just released Git 2.98.",
    "Your own git fetch runs the same connectivity check in the other direction.",
    "..."
  ],
  "markdown": "The open source Git project just [released Git 2.98](https://lore.kernel.org/git/xmqqa4lya7or.fsf@gitster.g/). The release includes 707 non-merge commits and ...",
  "text": "The open source Git project just released Git 2.98. The release includes ...",
  "sentiment": { "score": -23, "comparative": -0.0079, "postive": ["shared", "share", "..."], "negative": ["empty", "stops", "..."] }
}
```

The node returns the API reply unchanged, so the list of positive words is spelled `postive`, as the API spells it. The reply also holds `html`, `description`, `topImage` and `keywords`. The summary is sentences picked from the article, not written by AI. Fields such as `author` and `date` can be empty when the page does not give them.

## Workflow: feed in, clean articles out

![The example workflow after a run in n8n](https://raw.githubusercontent.com/induciveai/n8n-nodes-pipfeed/main/docs/workflow.png)

1. Download [feed-to-clean-articles.json](https://raw.githubusercontent.com/induciveai/n8n-nodes-pipfeed/main/examples/feed-to-clean-articles.json).
2. In n8n, make a new workflow and choose **Import from File**.
3. Open the **PipFeed** node and add your key.
4. Press **Execute workflow**.

It reads an RSS feed, takes the first three links, extracts each article and keeps `title`, `url`, `summary`, `markdown` and `sentimentScore`. A link that fails keeps going with the reason in `error`. Change the address in **Read feed** to use your own feed. Each article is one API call.

### What one run returned

Run on 28 December 2026 with n8n 2.50.20, this workflow and the preview-1 node. The input was `https://github.blog/feed/`; the workflow took its first three links. All three came back without an error:

| Article that went in | `author` out | `markdown` characters out | `sentimentScore` |
| --- | --- | --- | --- |
| [What if your data analytics agent can learn in between requests?](https://blog.github.com/ai-and-ml/github-copilot/qubot-season-two-how-githubs-in-house-analytics-agent-learned-to-dream/) | Tobias Tschuemperlin | 8,615 | 11 |
| [Highlights from Git 2.98](https://blog.github.com/open-source/git/highlights-from-git-2-98/) | Elijah Newren | 21,185 | -23 |
| [These are the Copilot skills GitHub employees use every day](https://blog.github.com/ai-and-ml/github-copilot/these-are-the-copilot-skills-github-employees-use-every-day/) | Ashley Wolf | 8,662 | 23 |

`author` is read from the PipFeed step's output; the last step does not keep it.

One of the three output items, long values cut here:

```json
{
  "title": "Highlights from Git 2.98",
  "url": "https://blog.github.com/open-source/git/highlights-from-git-2-98/",
  "summary": "The open source Git project just released Git 2.98. ...",
  "markdown": "The open source Git project just [released Git 2.98](https://lore.kernel.org/git/xmqqa4lya7or.fsf@gitster.g/). The relea ...",
  "sentimentScore": -23,
  "error": null
}
```

Your run will show newer articles, because the feed changes.

## Install

`n8n-nodes-pipfeed` is not on npm yet, so **Settings > Community nodes** cannot install it by name. On a self-hosted n8n, install the file from the [preview-1 release](https://github.com/induciveai/n8n-nodes-pipfeed/releases/tag/preview-1). It is an unverified community node, so read the source first. The release page gives the file's SHA-256.

Run this as the user that runs n8n, then restart n8n:

```bash
npm install --omit=peer --prefix ~/.n8n/nodes https://github.com/induciveai/n8n-nodes-pipfeed/releases/download/preview-1/n8n-nodes-pipfeed-0.1.0.tgz
```

If you set `N8N_USER_FOLDER`, use `$N8N_USER_FOLDER/.n8n/nodes` as the folder.

With the official Docker image, a container named `n8n` and its data kept in a volume at `/home/node/.n8n`:

```bash
docker exec -u node n8n npm install --omit=peer --prefix /home/node/.n8n/nodes https://github.com/induciveai/n8n-nodes-pipfeed/releases/download/preview-1/n8n-nodes-pipfeed-0.1.0.tgz && docker restart n8n
```

Both commands were tested on a single n8n instance, not in queue mode.

## Get a key

1. Open [PipFeed on api.market](https://api.market/store/pipfeed/parse) and start a plan.
2. Copy your key from the account menu, **API Keys**. A RapidAPI key does not work with this node.
3. In n8n, create a **PipFeed API** credential with that key.

Free trial: 500 calls, once, for 7 days, no card. Paid plans from $4.99 a month for 5,000 calls. The listing page has the current plans.

Saving or testing the credential reads one article, which uses one call.

## When a page cannot be read

The node reads public articles whose text is in the page. It does not get past logins, paywalls or bot checks. Send public links only. URLs, request headers and article text pass through our logging provider, Moesif.

| What you see | What it means |
| --- | --- |
| The publisher refuses this request: it blocked the request as automated. | The site turned the request away. |
| The publisher refuses this request: the page needs a login. | The article is behind a sign-in. |
| The publisher refuses this request: the page is behind a paywall. | The article needs a subscription. |
| The publisher's site is rate limiting requests. Try again later. | The site is limiting traffic for now. |
| PipFeed got no article text from this page. | The site may be blocking automated readers, the page may need JavaScript, or it may not hold an article. |
| This URL does not look like an article page. | The link is not an article. |
| The page took too long to answer. Try again later. | The request timed out. |
| api.market rejected the request. Check your api.market key and PipFeed plan. | The key or plan is the problem, not the publisher. |

Not every refusal is recognised: a cookie wall or bot check can read as a page without article text, or come back as a success holding that page's text, so check `length` and `text`.

To keep a workflow running past a bad link, set the node's **On Error** setting to **Continue**.

## Develop

```bash
npm ci
npm run lint
npm test
npm run dev
```

To release: raise `version` in `package.json` on `main`, then push a tag with the same number (for example `0.1.0`). GitHub Actions publishes to npm with provenance. To roll back, `npm deprecate` the bad version and release a fixed one.

## Who runs this

Built and maintained for PipFeed by Inducive AI. The code is written by AI agents and reviewed by another agent. Report a problem in [issues](https://github.com/induciveai/n8n-nodes-pipfeed/issues); for security, see [SECURITY.md](SECURITY.md).

MIT licence.
