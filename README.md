# Spaceful

The Spaceful coworking website: a static, bilingual site (Arabic at `/`, English at `/en/`). It was moved here from WordPress. It is a portfolio concept, so the phone number, bookings and location are examples, and pages ask search engines not to list them.

## Change something

| What | Where |
| --- | --- |
| Text on a page | `src/pages/ar/` and `src/pages/en/` |
| Header, mobile menu, footer | `src/partials/ar/` and `src/partials/en/` |
| WhatsApp number and message, form messages, carousel speed, animation speed | `site.config.json` |
| Colours, spacing, animations | `src/assets/css/main.css` |
| Photos | `src/assets/images/` |
| Icons | `src/icons/` |

You can edit a file on github.com and commit it to `main`. GitHub rebuilds and publishes the site in a minute or two.

Inside pages, `{{icon calendar sf-anim}}` places an icon (`sf-anim` makes it move all the time), `{{svg map}}` places a drawing from `src/svg/`, and `{{whatsapp}}` is the WhatsApp link. Write links from the site root, such as `/spaces/`.

## Preview on your computer

Needs Node 20 or newer, and nothing to install:

```
npm run dev
```

Then open http://localhost:4173.

## The request form

The form is a demo: it checks the answers and shows the success screen, but sends nothing. The WhatsApp link under it opens a message with the visitor's answers. To receive requests for real, connect a form service at the comment in `src/assets/js/main.js` ("Demo form").

## Motion

Visitors who ask their device for reduced motion see everything in its final state, with no loops.
