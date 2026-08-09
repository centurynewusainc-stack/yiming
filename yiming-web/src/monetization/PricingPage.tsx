import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { getAccountSession } from "../core/account";
import {
  BillingApiError,
  createCheckout,
  fetchBillingCatalog,
  fetchEntitlements,
  type BillingProduct,
  type EntitlementItem,
} from "../subscription/billingApi";
import { serifFontFamily } from "../styles/designTokens";

const fallback: BillingProduct[] = [
  {
    id: "free",
    name: "免费体验",
    type: "free",
    currency: "CNY",
    amountMinor: 0,
    interval: null,
    features: [{ feature: "simple_report", quantity: 1, period: "day" }],
  },
  {
    id: "deep_report_once",
    name: "深度报告",
    type: "one_time",
    currency: "CNY",
    amountMinor: 1990,
    interval: null,
    features: [{ feature: "deep_report", quantity: 1, period: "lifetime" }],
  },
  {
    id: "premium_monthly",
    name: "月度会员",
    type: "subscription",
    currency: "CNY",
    amountMinor: 3900,
    interval: "month",
    features: [
      { feature: "deep_report", quantity: 20, period: "billing_cycle" },
    ],
  },
];
const featureLabel = (value: string) =>
  ({
    simple_report: "简版咨询",
    deep_report: "深度报告",
    advisor_workspace: "顾问工作台",
    time_cards: "周期卡片",
  })[value] || value;
export default function PricingPage() {
  const [products, setProducts] = useState(fallback);
  const [providerReady, setProviderReady] = useState(false);
  const [entitlements, setEntitlements] = useState<EntitlementItem[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const loggedIn = Boolean(getAccountSession());
  useEffect(() => {
    void fetchBillingCatalog()
      .then((result) => {
        setProducts(result.products);
        setProviderReady(result.providerReady);
      })
      .catch(() => setMessage("探索方案暂时无法读取，请稍后再来。"));
    if (loggedIn)
      void fetchEntitlements()
        .then((result) => setEntitlements(result.items))
        .catch(() => undefined);
  }, [loggedIn]);
  const checkout = async (product: BillingProduct) => {
    if (!loggedIn) {
      setMessage("请先在出生档案中登录，再选择你的探索方案。");
      return;
    }
    setBusy(product.id);
    try {
      const result = await createCheckout(
        product.id,
        `checkout:${product.id}:${Date.now()}`,
      );
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      setMessage(
        error instanceof BillingApiError
          ? error.message
          : "暂时无法建立订单，请稍后重试",
      );
    } finally {
      setBusy("");
    }
  };
  return (
    <main className="min-h-screen bg-[#f6f0e4] py-12 text-[#17171B]">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="rounded-[1.25rem] border border-black/10 bg-[#efe7d8] p-8 md:p-12">
          <p className="mb-3 text-sm font-semibold tracking-[0.35em] text-[#8a7142]">
            探索方案
          </p>
          <h1
            className="text-4xl font-bold md:text-6xl"
            style={{ fontFamily: serifFontFamily }}
          >
            让每一次深入解读，都有清晰边界
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-9 text-[#5B5960]">
            从免费体验开始，或为需要反复推演的问题选择更深入的报告。你的咨询内容与购买记录彼此独立，解读不会因为方案不同而迎合结论。
          </p>
        </section>
        {message ? (
          <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            {message}
          </p>
        ) : null}
        {entitlements.length ? (
          <section className="rounded-xl border border-emerald-800/20 bg-emerald-50 p-5">
            <h2 className="font-black text-emerald-900">当前可用权益</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {entitlements.map((item) => (
                <span
                  key={item.id}
                  className="rounded-full bg-white px-3 py-2 text-sm text-emerald-900"
                >
                  {featureLabel(item.feature)} ·{" "}
                  {item.remaining === null
                    ? "不限次"
                    : `剩余 ${item.remaining}`}
                </span>
              ))}
            </div>
          </section>
        ) : null}
        <section className="grid gap-5 md:grid-cols-3">
          {products.map((product, index) => (
            <article
              key={product.id}
              className="rounded-[1rem] border border-black/10 bg-[#fffdf8] p-6"
              style={{ marginTop: `${index * 0.9}rem` }}
            >
              <h2 className="text-2xl font-bold">{product.name}</h2>
              <p className="mt-4 text-4xl font-black text-[#8a4a2a]">
                ¥
                {(product.amountMinor / 100).toFixed(
                  product.amountMinor % 100 ? 1 : 0,
                )}
                {product.interval === "month" ? " / 月" : ""}
              </p>
              <ul className="mt-6 space-y-3">
                {product.features.map((item) => (
                  <li
                    key={item.feature}
                    className="rounded-lg bg-[#efe7d8] px-4 py-3"
                  >
                    {featureLabel(item.feature)} ·{" "}
                    {item.quantity === null ? "不限次" : `${item.quantity} 次`}
                  </li>
                ))}
              </ul>
              {product.type === "free" ? (
                <Link
                  to="/consultation/new"
                  className="mt-6 inline-flex rounded-lg bg-[#17171B] px-5 py-3 font-bold text-white"
                >
                  从免费体验开始
                </Link>
              ) : (
                <button
                  disabled={!providerReady || busy === product.id}
                  onClick={() => void checkout(product)}
                  className="mt-6 w-full rounded-lg bg-[#17171B] px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === product.id
                    ? "正在为你准备"
                    : providerReady
                      ? "选择此方案"
                      : "即将开放"}
                </button>
              )}
            </article>
          ))}
        </section>
        <section className="flex items-start gap-3 rounded-xl border border-[#8a7142]/25 bg-white/50 p-4 text-sm leading-7 text-[#666]">
          <ShieldCheck size={18} className="mt-1 shrink-0 text-[#8a7142]" />
          <div>
            <p>
              每一次购买、使用与退款都有清晰记录，权益只会在支付确认后生效。
            </p>
            <p>
              续费、退款、发票与未成年人保护规则将在相应方案开放前完整呈现。
            </p>
            {!loggedIn ? (
              <p className="mt-2">
                <Link
                  to="/profile"
                  className="font-bold text-[#8a4a2a] underline"
                >
                  登录账号
                </Link>
                后即可在不同设备查看你的权益。
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
