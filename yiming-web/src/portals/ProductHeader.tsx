import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  BookOpenCheck,
  ChevronDown,
  Compass,
  Grid2X2,
  Menu,
  Settings2,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  X,
} from "lucide-react";
import DestinyIcon from "../components/ambient/DestinyIcon";
import { SettingsModal } from "../components/common/SettingsModal";
import { getAccountSession } from "../core/account";
import {
  isProductNavigationActive,
  productNavigation,
} from "./productNavigation";
import { releaseCapabilities } from "../core/releaseCapabilities";
import "./productHeader.css";

export const ProductHeader = () => {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [capabilitiesOpen, setCapabilitiesOpen] = useState(false);
  const displayName = getAccountSession()?.user.email.split("@")[0] || "访客";

  return (
    <>
      <header className="product-header">
        <Link
          to="/"
          className="product-header__brand"
          aria-label="AI Destiny OS 首页"
        >
          <span className="product-header__mark" aria-hidden="true">
            <DestinyIcon variant="brand" />
          </span>
          <span>AI Destiny OS</span>
        </Link>
        <nav className="product-header__nav" aria-label="产品功能导航">
          {productNavigation.map((item) => {
            const active = isProductNavigationActive(
              location.pathname,
              item.to,
            );
            return (
              <Link
                key={item.to}
                to={item.to}
                className={active ? "is-active" : undefined}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="product-header__actions">
          <button
            type="button"
            className="product-header__capabilities"
            aria-label="打开全部能力"
            aria-expanded={capabilitiesOpen}
            onClick={() => {
              setMenuOpen(false);
              setCapabilitiesOpen((value) => !value);
            }}
          >
            <Grid2X2 size={16} />
            <span>星命阁</span>
          </button>
          {releaseCapabilities.billing ? (
            <Link to="/pricing" className="product-header__upgrade">
              <Sparkles size={16} />
              升级会员
            </Link>
          ) : null}
          <Link
            to="/forecast/today"
            className="product-header__icon product-header__desktop"
            aria-label="查看今日提醒"
          >
            <Bell size={20} />
          </Link>
          <button
            type="button"
            className="product-header__profile"
            onClick={() => setSettingsOpen(true)}
            aria-label="打开设置"
          >
            <span className="product-header__avatar">
              <DestinyIcon variant="profile" />
            </span>
            <span className="product-header__desktop">{displayName}</span>
            <ChevronDown size={15} className="product-header__desktop" />
          </button>
          <button
            type="button"
            className="product-header__icon product-header__menu-button"
            aria-label={menuOpen ? "关闭导航" : "打开导航"}
            aria-expanded={menuOpen}
            onClick={() => {
              setCapabilitiesOpen(false);
              setMenuOpen((value) => !value);
            }}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {menuOpen ? (
          <nav
            className="product-header__mobile-nav"
            aria-label="移动端产品功能导航"
          >
            {productNavigation.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={
                  isProductNavigationActive(location.pathname, to)
                    ? "is-active"
                    : undefined
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </nav>
        ) : null}
        {capabilitiesOpen ? (
          <div
            className="product-header__capability-panel"
            role="dialog"
            aria-label="AI Destiny OS 全部能力"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) {
                setCapabilitiesOpen(false);
              }
            }}
          >
            <section>
              <h2>
                <Compass />
                命理术法
              </h2>
              <div>
                <Link to="/bazi">八字排盘</Link>
                {releaseCapabilities.candidateCharts ? <Link to="/ziwei">紫微斗数</Link> : null}
                {releaseCapabilities.candidateCharts ? <Link to="/astrology">西洋占星</Link> : null}
                {releaseCapabilities.candidateCharts ? <Link to="/human-design">人类图</Link> : null}
                <Link to="/liuyao">六爻问事</Link>
                <Link to="/qimen">奇门遁甲</Link>
                <Link to="/zhougong">梦境解读</Link>
                <Link to="/palmistry">手相分析</Link>
              </div>
            </section>
            <section>
              <h2>
                <WandSparkles />
                人生陪伴
              </h2>
              <div>
                <Link to="/profile">出生档案</Link>
                <Link to="/forecast/today">今日运势</Link>
                <Link to="/forecast/timeline">人生时间线</Link>
                <Link to="/advisor/conversations/workspaces">议题与复盘</Link>
                {releaseCapabilities.community ? <Link to="/community">主题交流</Link> : null}
                <Link to="/records">咨询档案</Link>
              </div>
            </section>
            {releaseCapabilities.adminTools ? (
              <section>
                <h2>
                  <BookOpenCheck />
                  知识与运营
                </h2>
                <div>
                  <Link to="/admin/knowledge">知识审阅</Link>
                  <Link to="/admin/knowledge/text-imports">典籍入库</Link>
                  <Link to="/admin/knowledge/graph">关系图谱</Link>
                  <Link to="/admin/operations">运行治理</Link>
                  {releaseCapabilities.enterprise ? <Link to="/enterprise">团队服务</Link> : null}
                </div>
              </section>
            ) : (
              <section>
                <h2>
                  <ShieldCheck />
                  可信使用
                </h2>
                <div>
                  <Link to="/records">咨询与引用档案</Link>
                  <Link to="/profile">出生资料与授权</Link>
                  {releaseCapabilities.billing ? <Link to="/pricing">会员方案</Link> : null}
                  <button
                    type="button"
                    onClick={() => {
                      setCapabilitiesOpen(false);
                      setSettingsOpen(true);
                    }}
                  >
                    <Settings2 />
                    账户设置
                  </button>
                </div>
              </section>
            )}
            <aside className="product-header__trust" aria-label="内容来源说明">
              <span><strong>程序计算</strong> 排盘与历法</span>
              <span><strong>典籍依据</strong> 可追溯知识</span>
              <span><strong>AI 解读</strong> 个性化表达</span>
            </aside>
          </div>
        ) : null}
      </header>
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
};
