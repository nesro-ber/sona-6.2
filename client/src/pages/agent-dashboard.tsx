import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import {
  Palmtree, Clock, CheckCircle2, Briefcase,
  FileText, CalendarClock,
} from "lucide-react";
import { useMyDemandes, useMissions, useUserProfile, type LaravelDemande } from "@/hooks/use-api";
import { useAuth } from "@/store/use-auth";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
} from "recharts";
import { useMemo } from "react";

const ORANGE      = "#E87722";
const ORANGE_LIGHT = "#FF9955";
const ORANGE_SOFT  = "#FFD2B0";
const GREEN   = "#22c55e";
const BLUE    = "#3b82f6";

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } } };

const AGENT_TYPES = ["conge", "attestation_travail", "releve_emoluments", "document", "correction"];

function isMissionActive(m: any, today: Date): boolean {
  if (!m.date_depart || !m.date_retour) return false;
  return new Date(m.date_depart) <= today && new Date(m.date_retour) >= today;
}


export function AgentDashboard() {
  const { user } = useAuth();
  const { data: demandes = [], isLoading: loadingReqs }     = useMyDemandes();
  const { data: missions  = [], isLoading: loadingMissions } = useMissions();
  const { data: profile,  isLoading: loadingProfile }       = useUserProfile(user.id > 0 ? user.id : null);

  const now   = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const currentYear = now.getFullYear();

  // Filter to this agent's own demandes, excluding ajout/recrutement types
  const myReqs = useMemo(
    () => (demandes as LaravelDemande[]).filter(
      (r) => r.user_id === user.id && AGENT_TYPES.includes(r.type_demande)
    ),
    [demandes, user.id],
  );

  const myMissions = useMemo(
    () => (missions as any[]).filter((m) => m.user_id === user.id),
    [missions, user.id],
  );

  // ── KPI: pending ─────────────────────────────────────────────────────────────
  const pendingReqs = useMemo(
    () => myReqs.filter((r) =>
      r.current_step === "a_responsable" ||
      r.current_step === "a_admin" ||
      r.current_step === "a_rh"
    ),
    [myReqs],
  );
  const pendingCount = pendingReqs.length;

  const pendingBreakdown = useMemo(() => ({
    conge:       pendingReqs.filter(r => r.type_demande === "conge").length,
    attestation: pendingReqs.filter(r => r.type_demande === "attestation_travail").length,
    releve:      pendingReqs.filter(r => r.type_demande === "releve_emoluments" || r.type_demande === "document").length,
    correction:  pendingReqs.filter(r => r.type_demande === "correction").length,
  }), [pendingReqs]);

  // ── KPI: approved ────────────────────────────────────────────────────────────
  const approvedReqs = useMemo(
    () => myReqs.filter((r) => {
      if (r.current_step !== "terminee") return false;
      if (!r.created_at) return true;
      return new Date(r.created_at).getFullYear() === currentYear;
    }),
    [myReqs, currentYear],
  );
  const approvedThisYear = approvedReqs.length;

  const approvedBreakdown = useMemo(() => ({
    conge:       approvedReqs.filter(r => r.type_demande === "conge").length,
    attestation: approvedReqs.filter(r => r.type_demande === "attestation_travail").length,
    releve:      approvedReqs.filter(r => r.type_demande === "releve_emoluments" || r.type_demande === "document").length,
    correction:  approvedReqs.filter(r => r.type_demande === "correction").length,
  }), [approvedReqs]);

  // ── Missions ──────────────────────────────────────────────────────────────────
  const activeMissions = useMemo(
    () => myMissions.filter((m) => isMissionActive(m, today)),
    [myMissions, today],
  );
  const latestMissionLabel = activeMissions[0]?.itineraire || activeMissions[0]?.description;

  // ── Leave balances — read directly from the user object ─────────────────────
  const laravelUser = user.laravelUser;
  const soldeAnnuel    = laravelUser?.solde_conge_annuel  ?? 0;
  const soldeRecup     = laravelUser?.solde_recuperation  ?? 0;
  const leaveBalance   = soldeAnnuel;
  const totalUsedDays  = soldeRecup;
  const totalDays      = soldeAnnuel + soldeRecup;
  const usedPct        = totalDays > 0 ? Math.round((soldeRecup / totalDays) * 100) : 0;

  const ringData = [
    soldeRecup   > 0 && { name: "Récupération utilisée", value: soldeRecup,   color: BLUE },
    soldeAnnuel  > 0 && { name: "Solde annuel restant",  value: soldeAnnuel,  color: ORANGE_SOFT },
  ].filter(Boolean) as { name: string; value: number; color: string }[];

  const emptyRing = ringData.length === 0;
  const fallbackRing = [{ name: "Aucun congé", value: 1, color: ORANGE_SOFT }];

  // ── Upcoming items ────────────────────────────────────────────────────────────
  const upcoming = useMemo(() => {
    const items: { id: string; label: string; date?: string; icon: any; color: string }[] = [];

    activeMissions.slice(0, 3).forEach((m: any) =>
      items.push({
        id:    `m-${m.id}`,
        label: `Mission : ${m.itineraire || m.description || `#${m.id}`}`,
        date:  m.date_depart
          ? `Départ le ${new Date(m.date_depart).toLocaleDateString("fr-FR")}`
          : undefined,
        icon:  Briefcase,
        color: ORANGE,
      }),
    );

    myReqs
      .filter((r) => r.type_demande === "conge" && r.current_step === "terminee")
      .slice(0, 3)
      .forEach((r) =>
        items.push({
          id:    `r-${r.id}`,
          label: `Congé approuvé`,
          date:  r.created_at
            ? new Date(r.created_at).toLocaleDateString("fr-FR")
            : undefined,
          icon:  Palmtree,
          color: GREEN,
        }),
      );

    myReqs
      .filter(
        (r) =>
          (r.type_demande === "document" || r.type_demande === "attestation_travail" || r.type_demande === "releve_emoluments") &&
          (r.current_step === "a_responsable" || r.current_step === "a_admin" || r.current_step === "a_rh")
      )
      .slice(0, 2)
      .forEach((r) =>
        items.push({
          id:    `d-${r.id}`,
          label: `Document en cours`,
          date:  r.created_at
            ? `Soumis le ${new Date(r.created_at).toLocaleDateString("fr-FR")}`
            : undefined,
          icon:  FileText,
          color: BLUE,
        }),
      );

    return items.slice(0, 5);
  }, [activeMissions, myReqs]);

  const kpis = [
    {
      title:   "Solde de Congés",
      value:   `${totalDays} j`,
      sub:     "",
      icon:    Palmtree,
      loading: false,
      leaveTooltip: { annuel: soldeAnnuel, recup: soldeRecup },
    },
    {
      title:   "Demandes en Attente",
      value:   pendingCount,
      sub:     "En cours de traitement",
      icon:    Clock,
      loading: loadingReqs,
      tooltip: loadingReqs ? null : pendingBreakdown,
    },
    {
      title:   "Demandes Approuvées",
      value:   approvedThisYear,
      sub:     `Cette année (${currentYear})`,
      icon:    CheckCircle2,
      loading: loadingReqs,
      tooltip: loadingReqs ? null : approvedBreakdown,
    },
    {
      title:   "Missions Actives",
      value:   activeMissions.length,
      sub:     latestMissionLabel ? `En cours : ${latestMissionLabel}` : "Aucune mission en cours",
      icon:    Briefcase,
      loading: loadingMissions,
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Bonjour, {user.fullName}</h1>
        <p className="text-muted-foreground text-lg">Voici un aperçu de votre espace personnel.</p>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, idx) => (
          <motion.div key={idx} variants={item}>
            <KpiCard
              title={k.title}
              value={k.value}
              sub={k.sub}
              icon={k.icon}
              loading={k.loading}
              tooltip={(k as any).tooltip}
              leaveTooltip={(k as any).leaveTooltip}
            />
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-2 gap-6">
        <Card className="enterprise-shadow rounded-2xl border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#E87722]">Utilisation de Congés</CardTitle>
            <CardDescription>
              {emptyRing
                ? "Aucun solde enregistré"
                : `${soldeRecup} j récup · ${soldeAnnuel} j annuel restant`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <>
              <div className="relative h-[230px] flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={emptyRing ? fallbackRing : ringData}
                        dataKey="value"
                        cx="50%" cy="50%"
                        innerRadius={70} outerRadius={100}
                        startAngle={90} endAngle={-270}
                        stroke="none"
                      >
                        {(emptyRing ? fallbackRing : ringData).map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      {!emptyRing && (
                        <Tooltip
                          contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }}
                          formatter={(val: number, name: string) => [`${val} j`, name]}
                        />
                      )}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    {emptyRing ? (
                      <>
                        <span className="text-4xl font-bold text-[#FFD2B0]">0%</span>
                        <span className="text-xs text-muted-foreground">utilisés</span>
                      </>
                    ) : (
                      <>
                        <span className="text-4xl font-bold text-[#E87722]">{usedPct}%</span>
                        <span className="text-xs text-muted-foreground">utilisés</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground pt-2 flex-wrap">
                  {(emptyRing ? fallbackRing : ringData).map((d, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                      {d.name}
                    </span>
                  ))}
                </div>
            </>
          </CardContent>
        </Card>

        <Card className="enterprise-shadow rounded-2xl border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#E87722]">Mes Prochaines Échéances</CardTitle>
            <CardDescription>Missions en cours, congés et documents à venir</CardDescription>
          </CardHeader>
          <CardContent>
            {(loadingReqs || loadingMissions) ? (
              <Skeleton className="h-24 w-full" />
            ) : upcoming.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <CalendarClock className="h-8 w-8 mb-2 opacity-30" />
                <p className="text-sm">Aucune échéance à venir</p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcoming.map((u) => {
                  const Icon = u.icon;
                  return (
                    <div key={u.id} data-testid={`upcoming-${u.id}`} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: `${u.color}15`, color: u.color }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium leading-tight">{u.label}</p>
                        {u.date && <p className="text-xs text-muted-foreground">{u.date}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

type BreakdownTooltip = { conge: number; attestation: number; releve: number; correction: number };
type LeaveTooltip = { annuel: number; recup: number };

function KpiCard({
  title, value, sub, icon: Icon, loading, tooltip, leaveTooltip,
}: {
  title: string;
  value: any;
  sub: string;
  icon: any;
  loading?: boolean;
  tooltip?: BreakdownTooltip | null;
  leaveTooltip?: LeaveTooltip | null;
}) {
  const card = (
    <Card
      data-testid={`card-kpi-${title}`}
      className="enterprise-shadow rounded-2xl border-none overflow-hidden group hover:shadow-lg transition-all duration-300 cursor-default"
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between pb-3">
          <p className="text-sm font-medium text-muted-foreground leading-tight">{title}</p>
          <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-orange-50 text-[#E87722] group-hover:scale-110 transition-transform duration-300">
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {loading ? (
            <Skeleton className="h-9 w-24" />
          ) : (
            <span
              data-testid={`text-kpi-value-${title}`}
              className="text-3xl font-bold tracking-tight text-foreground"
            >
              {value}
            </span>
          )}
          {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
        </div>
      </CardContent>
    </Card>
  );

  if (leaveTooltip) {
    return (
      <TooltipProvider delayDuration={100}>
        <UiTooltip>
          <TooltipTrigger asChild>{card}</TooltipTrigger>
          <TooltipContent
            side="bottom"
            className="rounded-xl border border-orange-100 bg-white shadow-lg px-4 py-3 text-sm text-slate-700"
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-6">
                <span className="text-slate-500">Congés annuel</span>
                <span className="font-bold text-[#E87722]">{leaveTooltip.annuel} j</span>
              </div>
              <div className="flex items-center justify-between gap-6">
                <span className="text-slate-500">Congés récup</span>
                <span className="font-bold text-[#E87722]">{leaveTooltip.recup} j</span>
              </div>
            </div>
          </TooltipContent>
        </UiTooltip>
      </TooltipProvider>
    );
  }

  if (!tooltip) return card;

  const rows = [
    { label: "Dem. congé",          count: tooltip.conge },
    { label: "Attestation travail", count: tooltip.attestation },
    { label: "Relevé d'émoluments", count: tooltip.releve },
    { label: "Modification profil", count: tooltip.correction },
  ].filter(r => r.count > 0);

  if (rows.length === 0) return card;

  return (
    <TooltipProvider delayDuration={100}>
      <UiTooltip>
        <TooltipTrigger asChild>{card}</TooltipTrigger>
        <TooltipContent
          side="bottom"
          className="rounded-xl border border-orange-100 bg-white shadow-lg px-4 py-3 text-sm text-slate-700"
        >
          <div className="flex flex-col gap-1.5">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-6">
                <span className="text-slate-500">{r.label}</span>
                <span className="font-bold text-[#E87722]">{r.count}</span>
              </div>
            ))}
          </div>
        </TooltipContent>
      </UiTooltip>
    </TooltipProvider>
  );
}
