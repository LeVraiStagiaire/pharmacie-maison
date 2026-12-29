self.__MIDDLEWARE_MATCHERS = [
  {
    "regexp": "^\\/pharmacie-maison(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!manifest\\.webmanifest$|icones\\/).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
    "originalSource": "/((?!manifest\\.webmanifest$|icones/).*)"
  }
];self.__MIDDLEWARE_MATCHERS_CB && self.__MIDDLEWARE_MATCHERS_CB()