export const FRIENDS_TEXT = {
  en: { title: "Friends", back: "Back", search: "Search Friend...", friends: "Friends", mine: "My Friends", received: "Received Requests", sent: "Sent Requests",
    add: "Add Friend", enter: "Enter player name or ID...", send: "Send Request", online: "Online", offline: "Offline", invite: "Invite to Match", gift: "Gift (coming soon)",
    remove: "Remove", confirm: "Remove this friend?", yes: "Yes", no: "No", wants: "Wants to be your friend", was: "Request sent", pending: "Pending", cancel: "Cancel",
    accept: "Accept", reject: "Reject", room: "Choose a room", coins: "coins", invited: "Invite sent, waiting…", declined: "Invite declined", from: "invites you to a match",
    open: "Open Friends", player: "Player", loading: "Loading…", empty: "No friends yet", none: "No requests",
    msg: { ok: "Request sent", self: "That is you", friend: "Already Friends", sent: "Request already pending", received: "This player already sent you a request", notfound: "No player found",
      signedOut: "Sign in first", setup: "Friends server is not set up yet", network: "No connection", funds: "Not enough coins (you or your friend)", offline: "Your friend is offline",
      busy: "A player is already in a match", language: "Switch to the inviter's language first", expired: "This request or invite is no longer available", limit: "Too many pending requests" } },
  fa: { title: "دوستان", back: "بازگشت", search: "جست‌وجوی دوست...", friends: "دوست", mine: "دوستان من", received: "درخواست‌های دریافتی", sent: "درخواست‌های ارسالی",
    add: "افزودن دوست", enter: "نام بازیکن یا شناسه...", send: "ارسال درخواست", online: "آنلاین", offline: "آفلاین", invite: "دعوت به مسابقه", gift: "هدیه (به‌زودی)",
    remove: "حذف", confirm: "این دوست حذف شود؟", yes: "بله", no: "خیر", wants: "می‌خواهد دوست شما باشد", was: "درخواست ارسال شد", pending: "در انتظار", cancel: "لغو",
    accept: "قبول", reject: "رد", room: "اتاق را انتخاب کنید", coins: "سکه", invited: "دعوت ارسال شد، منتظر…", declined: "دعوت رد شد", from: "شما را به مسابقه دعوت کرد",
    open: "صفحه دوستان", player: "بازیکن", loading: "در حال بارگذاری…", empty: "هنوز دوستی ندارید", none: "درخواستی نیست",
    msg: { ok: "درخواست ارسال شد", self: "این خود شما هستید", friend: "از قبل دوست هستید", sent: "درخواست قبلی هنوز در انتظار است", received: "این بازیکن برای شما درخواست فرستاده است", notfound: "بازیکنی پیدا نشد",
      signedOut: "اول وارد حساب شوید", setup: "سرور دوستان هنوز راه‌اندازی نشده", network: "اتصال برقرار نیست", funds: "سکه شما یا دوستتان کافی نیست", offline: "دوست شما آفلاین است",
      busy: "یکی از بازیکنان در مسابقه است", language: "اول زبان بازی را مثل دعوت‌کننده کنید", expired: "این درخواست یا دعوت دیگر معتبر نیست", limit: "درخواست‌های در انتظار زیاد است" } },
} as const;
export type FriendsText = (typeof FRIENDS_TEXT)["en" | "fa"];
export type FriendsMessage = keyof FriendsText["msg"];
