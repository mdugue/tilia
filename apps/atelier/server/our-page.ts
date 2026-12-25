/** Only our own page may use this server, not another site's. */
export const isFromOurPage = (request: Request): boolean =>
  request.headers.get("sec-fetch-site") === "same-origin";
