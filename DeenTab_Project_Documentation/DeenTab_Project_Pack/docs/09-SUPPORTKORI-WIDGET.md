# 09 — SupportKori Widget Integration

## 1. Owner-provided embed snippet

The project owner supplied this exact snippet:

```html
<script
  src="https://www.supportkori.com/widget.js"
  data-id="nayemhossain"
  data-message="Support nayemhossain"
  data-color="#10B981"
  data-position="right"
></script>
```

Requested placement:
- fixed at the bottom-right of the DeenTab New Tab page
- preserve creator ID: `nayemhossain`
- preserve message: `Support nayemhossain`
- preserve color: `#10B981`
- preserve position: `right`

## 2. Manifest V3 limitation

Chrome Extension Manifest V3 applies a restrictive Content Security Policy to extension pages. Remotely hosted JavaScript is not permitted as executable code in the extension page. Therefore, the exact remote `<script src>` snippet must not simply be pasted into `newtab.html` or dynamically injected.

This is a browser security restriction, not a DeenTab backend requirement.

## 3. Required provider confirmation

Ask SupportKori:
1. Do you provide an iframe embed URL or iframe integration for this widget?
2. Is the widget supported inside a Chrome Extension New Tab page?
3. What exact iframe URL and required attributes should be used?
4. Does the iframe permit embedding by external extension origins?
5. Does the widget require popups, payment redirects or other iframe permissions?
6. Is there a documented CSP/frame-ancestors requirement?

Do not invent an iframe URL.

## 4. Preferred implementation if officially supported

- Create a fixed bottom-right container.
- Render the provider-approved iframe.
- Use only the exact iframe URL and attributes supplied by SupportKori.
- Add the minimum required `frame-src` origin to the extension CSP.
- Use sandbox attributes only after the provider documents required capabilities.
- Ensure it does not cover dashboard content or keyboard focus targets.
- Test on Chrome and Edge.

## 5. Safe fallback

Until an approved embed is available, render a small fixed Support button that opens the creator's public SupportKori page in a new tab:

`https://www.supportkori.com/nayemhossain`

Use a normal anchor or `chrome.tabs.create`/`window.open` pattern allowed by the extension page. Do not load the remote widget JavaScript.

## 6. Do not

- disable extension CSP
- use `unsafe-eval`
- fetch remote JavaScript and execute it
- use eval or Function to run widget code
- copy undocumented widget internals
- create a fake iframe URL
- send DeenTab user data to SupportKori

## 7. Acceptance criteria

- Widget/control appears bottom-right.
- Does not overlap prayer or Quran content.
- Creator identity and color match owner-provided settings.
- No remote JavaScript executes in the extension context.
- If iframe is used, provider has explicitly documented and approved it.
- Otherwise the fallback opens the correct creator page.
