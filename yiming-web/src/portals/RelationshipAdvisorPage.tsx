import { ChevronDown, Heart, MessageCircleHeart, Send, Sparkles } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { getAnonymousBirthProfile } from "../core/anonymousProfile";
import { EINSTEIN_CASE_SUBJECT } from "../core/historicalCase";
import {
  buildPortalDestinyExperience,
  calculateZodiacCompatibility,
  zodiacSigns,
} from "../core/portalDestinyExperience";
import { DestinyWorkspace } from "./DestinyWorkspace";
import { useHistoricalCaseInsight } from "./useHistoricalCaseInsight";

const RelationshipAdvisorPage = () => {
  const navigate = useNavigate();
  const experience = useMemo(
    () => buildPortalDestinyExperience(getAnonymousBirthProfile()),
    [],
  );
  const ownSign = experience.astrology?.sun.sign || "天秤";
  const [leftSign, setLeftSign] = useState(ownSign);
  const [rightSign, setRightSign] = useState("双子");
  const [question, setQuestion] = useState("");
  const { insight: relationshipInsight } = useHistoricalCaseInsight("relationship");
  const activeRelationshipInsight =
    experience.reading.isDemo ||
    experience.reading.birthDate === EINSTEIN_CASE_SUBJECT.birthDate
      ? relationshipInsight
      : null;
  const match = calculateZodiacCompatibility(leftSign, rightSign);
  const relationshipScore =
    experience.annual
      .find((item) => item.year === experience.reading.current.year)
      ?.scores.find((item) => item.domain === "relationship")?.score || 72;
  const fortuneCards = [
    {
      label: "今日运势",
      score: Math.max(45, relationshipScore - 3),
      keywords: ["心动", "真诚", "观察"],
      tone: "rose",
    },
    {
      label: "本周运势",
      score: relationshipScore,
      keywords: ["沟通", "理解", "陪伴"],
      tone: "violet",
    },
    {
      label: "本月运势",
      score: Math.min(95, relationshipScore + 5),
      keywords: ["浪漫", "机遇", "承诺"],
      tone: "gold",
    },
  ];
  const ask = (event: FormEvent) => {
    event.preventDefault();
    const value = question.trim();
    navigate(
      value
        ? `/consultation/new?category=relationship&question=${encodeURIComponent(value)}`
        : "/consultation/new?category=relationship",
    );
  };

  return (
    <DestinyWorkspace tone="rose">
      <section className="portal-love-page">
        <section className="portal-love-page__fortune">
          <header>
            <div>
              <span className="portal-love-page__title-icon">
                <Heart />
              </span>
              <h1 className="celestial-gold-title">情感运势</h1>
              <p>{experience.reading.subjectName} · 洞悉今日，把握爱情机遇</p>
            </div>
            <blockquote>“ 爱情是一场星辰指引的美丽旅程 ”</blockquote>
          </header>
          {activeRelationshipInsight ? (
            <article className="portal-love-page__profile-verdict" data-testid="relationship-primary-deepseek-result">
              <span><Sparkles />爱因斯坦档案 · DeepSeek 情感实算</span>
              <div>
                <h2>{activeRelationshipInsight.title}</h2>
                <p>{activeRelationshipInsight.conclusion}</p>
              </div>
              <footer>{activeRelationshipInsight.basisSignals.slice(0, 4).map((signal) => <b key={signal}>{signal}</b>)}</footer>
            </article>
          ) : null}
          <div>
            {fortuneCards.map((card) => (
              <article key={card.label} data-tone={card.tone}>
                <div>
                  <span>
                    <Sparkles />
                    {card.label}
                  </span>
                  <strong>
                    {card.score}
                    <small>/100</small>
                  </strong>
                  <div className="portal-love-page__hearts">
                    {Array.from({ length: 8 }, (_, index) => (
                      <Heart
                        key={index}
                        className={
                          index < Math.round(card.score / 12.5)
                            ? "is-filled"
                            : ""
                        }
                      />
                    ))}
                  </div>
                </div>
                <div className="portal-love-page__orb">
                  <Heart />
                </div>
                <footer>
                  <span>关键词</span>
                  {card.keywords.map((keyword) => (
                    <em key={keyword}>{keyword}</em>
                  ))}
                </footer>
              </article>
            ))}
          </div>
        </section>

        <section className="portal-love-page__match">
          <header>
            <span className="portal-love-page__title-icon">
              <Sparkles />
            </span>
            <h2 className="celestial-gold-title">星座配对</h2>
            <p>选择两个人的太阳星座，看看两种能量如何相遇</p>
          </header>
          <div className="portal-love-page__match-grid">
            <label>
              <span>选择你的星座</span>
              <div>
                <b>{match.left.glyph}</b>
                <span className="portal-zodiac-select">
                  <select aria-label="选择你的星座" value={leftSign} onChange={(event) => setLeftSign(event.target.value)}>
                    {zodiacSigns.map((sign) => <option key={sign.name}>{sign.name}</option>)}
                  </select>
                  <ChevronDown aria-hidden="true" />
                </span>
                <small>{match.left.element}象星座</small>
              </div>
            </label>
            <div className="portal-love-page__connector">
              <i />
              <Heart />
              <i />
            </div>
            <label>
              <span>选择对方星座</span>
              <div>
                <b>{match.right.glyph}</b>
                <span className="portal-zodiac-select">
                  <select aria-label="选择对方星座" value={rightSign} onChange={(event) => setRightSign(event.target.value)}>
                    {zodiacSigns.map((sign) => <option key={sign.name}>{sign.name}</option>)}
                  </select>
                  <ChevronDown aria-hidden="true" />
                </span>
                <small>{match.right.element}象星座</small>
              </div>
            </label>
            <article className="portal-love-page__match-score">
              <span>配对指数</span>
              <strong>{match.score}%</strong>
              <div>
                {Array.from({ length: 6 }, (_, index) => (
                  <Heart
                    key={index}
                    className={
                      index < Math.round(match.score / 16.7) ? "is-filled" : ""
                    }
                  />
                ))}
              </div>
              <b>{match.title}</b>
            </article>
            <article className="portal-love-page__match-advice">
              <span>
                <Sparkles />
                相处建议
              </span>
              <p>
                {match.advice} 不妨从{match.keywords.join("、")}
                开始建立真实互动，让彼此的回应告诉你们答案。
              </p>
              <small>
                配对揭示的是相处倾向，真正的默契仍来自理解、表达与回应。
              </small>
            </article>
          </div>
        </section>

        <section className="portal-love-page__chat">
          <header>
            <span className="portal-love-page__title-icon">
              <MessageCircleHeart />
            </span>
            <h2 className="celestial-gold-title">情感问答</h2>
            <p>把难以言明的感受，慢慢说清楚</p>
          </header>
          <div>
            <aside>
              <span>历史对话</span>
              <p>如何判断对方是否喜欢我？</p>
              <p>分手后如何走出阴影？</p>
              <p>异地恋如何维持感情？</p>
            </aside>
            <section>
              <div className="portal-love-page__bubble portal-love-page__bubble--user">
                从这份出生档案看，长期亲密关系模式与相处课题是什么？
              </div>
              <div className="portal-love-page__bubble">
                <Heart />
                <p>
                  {relationshipInsight?.conclusion || "完成出生档案后，顾问会把关系倾向、现实处境与可验证行动放在一起解读。"}
                </p>
              </div>
              <form onSubmit={ask}>
                <label htmlFor="love-question">输入情感问题</label>
                <input
                  id="love-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="输入你的情感问题，AI 将结合出生档案提供建议…"
                />
                <button type="submit">
                  <Send />
                  发送
                </button>
              </form>
            </section>
          </div>
        </section>
      </section>
    </DestinyWorkspace>
  );
};

export default RelationshipAdvisorPage;
