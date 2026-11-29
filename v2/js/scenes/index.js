// 場景清單：新增場景時，在這裡註冊並加進 ORDER
import { deposit } from "./deposit.js";
import { wage } from "./wage.js";
import { crash } from "./crash.js";
import { shop } from "./shop.js";

export const SC = { deposit, wage, crash, shop };
export const ORDER = ["deposit", "wage", "crash", "shop"];
