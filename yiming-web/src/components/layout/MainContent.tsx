import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Suspense, lazy } from "react";
import { ProductHeader } from "../../portals/ProductHeader";
import { RouteErrorBoundary } from "./RouteErrorBoundary";
import { releaseCapabilities } from "../../core/releaseCapabilities";

// 懒加载页面组件
const HomePage = lazy(() => import("../../pages/HomePage"));
// 懒加载游戏组件
const LiuYaoPage = lazy(() => import("../../games/liuyao/LiuYaoPage"));
const QiMenPage = lazy(() => import("../../games/qimen/QiMenPage"));
const BaZiPage = lazy(() => import("../../games/bazi/BaZiPage"));
const PalmistryPage = lazy(() => import("../../games/palmistry/PalmistryPage"));
const ZhouGongPage = lazy(() => import("../../games/zhougong/ZhouGongPage"));
const LifeKlinePage = lazy(() => import("../../games/lifekline/LifeKlinePage"));
const ZiweiPage = lazy(() => import("../../games/ziwei/ZiweiPage"));
const AstrologyPage = lazy(() => import("../../games/astrology/AstrologyPage"));
const HumanDesignPage = lazy(
  () => import("../../games/human-design/HumanDesignPage"),
);
const ConsultationStartPage = lazy(
  () => import("../../consultation/ConsultationStartPage"),
);
const MethodRecommendationPage = lazy(
  () => import("../../consultation/MethodRecommendationPage"),
);
const ReportPage = lazy(() => import("../../consultation/ReportPage"));
const FollowUpChatPage = lazy(
  () => import("../../consultation/FollowUpChatPage"),
);
const SharePage = lazy(() => import("../../consultation/SharePage"));
const PublicSharePage = lazy(
  () => import("../../consultation/PublicSharePage"),
);
const ConsultationRecordsPage = lazy(
  () => import("../../records/ConsultationRecordsPage"),
);
const ConsultationRecordDetailPage = lazy(
  () => import("../../records/ConsultationRecordDetailPage"),
);
const ProfilePage = lazy(() => import("../../profile/ProfilePage"));
const StagePage = lazy(() => import("../../time/StagePage"));
const AdvisorWorkspacePage = lazy(
  () => import("../../advisor/AdvisorWorkspacePage"),
);
const KnowledgeReviewPage = lazy(
  () => import("../../admin/knowledge/KnowledgeReviewPage"),
);
const KnowledgeGraphPage = lazy(
  () => import("../../admin/knowledge/KnowledgeGraphPage"),
);
const TextBookImportPage = lazy(
  () => import("../../admin/knowledge/TextBookImportPage"),
);
const PricingPage = lazy(() => import("../../monetization/PricingPage"));
const CommunityPage = lazy(() => import("../../community/CommunityPage"));
const OperationsPage = lazy(
  () => import("../../admin/operations/OperationsPage"),
);
const EnterprisePage = lazy(() => import("../../enterprise/EnterprisePage"));
const DestinyOverviewPage = lazy(
  () => import("../../portals/DestinyOverviewPage"),
);
const AnnualForecastPage = lazy(
  () => import("../../portals/AnnualForecastPage"),
);
const CareerAdvisorPage = lazy(() => import("../../portals/CareerAdvisorPage"));
const RelationshipAdvisorPage = lazy(
  () => import("../../portals/RelationshipAdvisorPage"),
);
const AdvisorConversationHubPage = lazy(
  () => import("../../portals/AdvisorConversationHubPage"),
);
const NotFoundPage = lazy(() => import("../../pages/NotFoundPage"));

// 加载中组件
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="flex flex-col items-center space-y-4">
      <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-white text-sm">星图展开中…</p>
    </div>
  </div>
);

const MainContent: React.FC = () => {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isPortal =
    /^\/(destiny|forecast|profile|records|advisor\/(career|relationship|conversations))$/.test(
      location.pathname,
    );
  const workspaceVisual = (() => {
    if (
      /^\/(bazi|liuyao|qimen|palmistry|zhougong|lifekline|ziwei|astrology|human-design|forecast\/timeline)/.test(
        location.pathname,
      )
    )
      return "chart";
    if (location.pathname === "/time" || location.pathname === "/forecast/today") return "time";
    if (/^\/advisor\/career/.test(location.pathname)) return "chart";
    if (/^\/advisor\/relationship/.test(location.pathname)) return "oracle";
    if (/^\/(consultation|advisor)/.test(location.pathname)) return "oracle";
    if (/^\/(records|profile|share)/.test(location.pathname)) return "archive";
    return "reference";
  })();

  // 页面切换动画变体
  const pageVariants = {
    initial: {
      opacity: 0,
      y: 20,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: "easeOut" as const,
      },
    },
    exit: {
      opacity: 0,
      y: -20,
      transition: {
        duration: 0.3,
        ease: "easeIn" as const,
      },
    },
  };

  return (
    <motion.div
      className={`flex-1 min-h-screen ${isHome ? "bg-[#090b17]" : "bg-transparent"}`}
      layout
    >
      {/* 内容容器 - 在内容栏中居中，大屏幕时限制最大宽度 */}
      {!isHome && !isPortal && <ProductHeader />}
      <div className="w-full min-h-screen flex justify-center">
        <div
          className={
            isHome
              ? "w-full"
              : `destiny-workbench destiny-workbench--${workspaceVisual} w-full ${isPortal ? (location.pathname === "/destiny" ? "max-w-[2048px]" : "max-w-[1920px]") : "max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-12"}`
          }
        >
          <div className="min-h-screen">
            <RouteErrorBoundary key={location.pathname}>
            <Suspense fallback={<LoadingSpinner />}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className={isHome ? "w-full" : "destiny-route w-full"}
                >
                  <Routes location={location}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/masters" element={<Navigate to="/" replace />} />
                    <Route path="/liuyao" element={<LiuYaoPage />} />
                    <Route path="/qimen" element={<QiMenPage />} />
                    <Route path="/bazi" element={<BaZiPage />} />
                    <Route path="/palmistry" element={<PalmistryPage />} />
                    <Route path="/zhougong" element={<ZhouGongPage />} />
                    <Route path="/lifekline" element={<Navigate to="/forecast/timeline" replace />} />
                    <Route path="/ziwei" element={releaseCapabilities.candidateCharts ? <ZiweiPage /> : <Navigate to="/destiny" replace />} />
                    <Route path="/astrology" element={releaseCapabilities.candidateCharts ? <AstrologyPage /> : <Navigate to="/destiny" replace />} />
                    <Route path="/human-design" element={releaseCapabilities.candidateCharts ? <HumanDesignPage /> : <Navigate to="/destiny" replace />} />
                    <Route
                      path="/consultation/new"
                      element={<ConsultationStartPage />}
                    />
                    <Route
                      path="/consultation/:threadId/method"
                      element={<MethodRecommendationPage />}
                    />
                    <Route
                      path="/consultation/:threadId/report"
                      element={<ReportPage />}
                    />
                    <Route
                      path="/consultation/:threadId/chat"
                      element={<FollowUpChatPage />}
                    />
                    <Route
                      path="/consultation/:threadId/share"
                      element={<SharePage />}
                    />
                    <Route
                      path="/share/:snapshotId"
                      element={<PublicSharePage />}
                    />
                    <Route
                      path="/records"
                      element={<ConsultationRecordsPage />}
                    />
                    <Route
                      path="/records/:threadId"
                      element={<ConsultationRecordDetailPage />}
                    />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/time" element={<Navigate to="/forecast/today" replace />} />
                    <Route path="/advisor" element={<Navigate to="/advisor/conversations/workspaces" replace />} />
                    <Route path="/destiny" element={<DestinyOverviewPage />} />
                    <Route path="/forecast" element={<AnnualForecastPage />} />
                    <Route path="/forecast/today" element={<StagePage />} />
                    <Route path="/forecast/timeline" element={<LifeKlinePage />} />
                    <Route
                      path="/advisor/career"
                      element={<CareerAdvisorPage />}
                    />
                    <Route
                      path="/advisor/relationship"
                      element={<RelationshipAdvisorPage />}
                    />
                    <Route
                      path="/advisor/conversations"
                      element={<AdvisorConversationHubPage />}
                    />
                    <Route
                      path="/advisor/conversations/workspaces"
                      element={<AdvisorWorkspacePage />}
                    />
                    <Route
                      path="/admin/knowledge"
                      element={releaseCapabilities.adminTools ? <KnowledgeReviewPage /> : <Navigate to="/" replace />}
                    />
                    <Route
                      path="/admin/knowledge/graph"
                      element={releaseCapabilities.adminTools ? <KnowledgeGraphPage /> : <Navigate to="/" replace />}
                    />
                    <Route
                      path="/admin/knowledge/text-imports"
                      element={releaseCapabilities.adminTools ? <TextBookImportPage /> : <Navigate to="/" replace />}
                    />
                    <Route path="/pricing" element={releaseCapabilities.billing ? <PricingPage /> : <Navigate to="/" replace />} />
                    <Route path="/community" element={releaseCapabilities.community ? <CommunityPage /> : <Navigate to="/" replace />} />
                    <Route
                      path="/admin/operations"
                      element={releaseCapabilities.adminTools ? <OperationsPage /> : <Navigate to="/" replace />}
                    />
                    <Route path="/enterprise" element={releaseCapabilities.enterprise ? <EnterprisePage /> : <Navigate to="/" replace />} />
                    <Route
                      path="/settings"
                      element={<Navigate to="/profile" replace />}
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </motion.div>
              </AnimatePresence>
            </Suspense>
            </RouteErrorBoundary>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default MainContent;
