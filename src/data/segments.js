/** 標題斷行：在、：，｜／ 之後與（之前切段，每段 inline-block，換行只會落在段與段之間。文字不變。 */
export const segments = (t) => t.split(/(?<=[、：，｜／？；])|(?=（)/).filter(Boolean)
  // 「一、」「三之一、」這種編號跟著後面的標題走，不自成一段
  .reduce((out, x) => (/^[一二三四五六七八九十之]+、$/.test(out.at(-1) ?? '') ? [...out.slice(0, -1), out.at(-1) + x] : [...out, x]), []);
