/*
 * The English message catalogue. Components say `t("some.key")` instead of
 * writing the text, so a Hindi catalogue (hi.ts, the same keys) can be added
 * without touching a component. Placeholders are {name}; a message with a
 * count has `_one` and `_other` forms (see tn()).
 */
export const en = {
  // Shell: header, navigation, footer
  "shell.header.home": "Femxo home",
  "shell.header.nav": "Account and cart",
  "shell.header.prime": "Prime",
  "shell.header.account": "Account",
  "shell.header.wishlist": "Wishlist",
  "shell.header.cart": "Cart",
  "nav.breadcrumb": "Breadcrumb",
  "nav.skip": "Skip to content",
  "category.subcategories": "{name} subcategories",
  "product.about": "About this product",
  "product.details": "Details",
  "product.returns": "Returns",
  "product.returnable": "Returnable",
  "product.notReturnable": "Not returnable",
  "product.related": "You may also like",
  "shell.nav.categories": "Shop by category",
  "shell.nav.main": "Main",
  "shell.nav.home": "Home",
  "shell.nav.categoriesButton": "Categories",
  "shell.nav.allCategories": "All categories",
  "shell.footer.prime": "Femxo Prime",
  "shell.footer.help": "Help & support",
  "shell.footer.about": "About Femxo",
  "shell.footer.copyright": "© Femxo Consultancy Services Pvt. Ltd.",

  // Sign in and sign up
  "auth.accountReady": "Your account is ready. Sign in to start shopping.",
  "auth.newHere": "New to Femxo?",
  "auth.createAccountLink": "Create an account",
  "auth.haveAccount": "Already have an account?",
  "auth.signInLink": "Sign in",

  // The cart link in the header
  "cart.link_one": "Cart, {count} item",
  "cart.link_other": "Cart, {count} items",

  // Home
  "home.title": "Femxo store",
  "banners.label": "Offers",
  "banners.slide": "{n} of {total}",
  "banners.prev": "Previous offer",
  "banners.next": "Next offer",
  "banners.goTo": "Show offer {n}",
  "home.unavailable.title": "The store is taking a break",
  "home.unavailable.message": "We couldn't load the catalog just now. Please try again in a moment.",
  "home.deals": "Today's deals",
  "home.primePicks": "Prime picks",
  "home.primeStrip.title": "Femxo Prime",
  "home.primeStrip.text": "Member prices on the Femxo store.",
  "home.primeStrip.cta": "See Prime plans",

  // Pages that couldn't be shown
  "notFound.title": "We couldn't find that page",
  "notFound.message": "It may have moved, or the link may be wrong.",
  "notFound.cta": "Back to the store",
  "error.title": "Something went wrong",
  "error.message": "We couldn't show this page. Try again, or head back to the store.",
  "error.retry": "Try again",
  "error.home": "Back to the store",
  "error.requestId": "Reference: {id}",
  "offline.title": "You're offline",
  "offline.message": "Check your connection. Pages you've already opened still work, and we'll reconnect on our own.",
  "offline.retry": "Try again",
  "offline.home": "Back to the store",
  // Campaigns (ADR 0022): coupon chips and flash deals on the home page
  "campaign.coupon.title": "Offers for you",
  "campaign.coupon.percentOff": "{percent}% off",
  "campaign.coupon.upTo": "up to {amount}",
  "campaign.coupon.amountOff": "{amount} off",
  "campaign.coupon.minOrder": "on orders above {amount}",
  "campaign.coupon.primeOnly": "Prime members only",
  "campaign.coupon.copy": "Copy coupon code {code}",
  "campaign.coupon.copied": "Copied {code}. Apply it at checkout.",
  "campaign.coupon.copyFailed": "Couldn't copy. The code is {code}.",
  "campaign.flash.endsIn": "Ends in",
} as const;

export type MessageKey = keyof typeof en;
