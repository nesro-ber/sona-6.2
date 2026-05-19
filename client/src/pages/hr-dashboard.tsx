import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import { Inbox, UserPlus, CheckCircle2, FileCheck2 } from "lucide-react";
import { useMyDemandes, useRecrutements } from "@/hooks/use-api";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from "recharts";
import { useMemo } from "react";

const ORANGE = "#E87722";
const ORANGE_LIGHT = "#FF9955";
const ORANGE_SOFT = "#FFD2B0";
const GREEN = "#22c55e";
const RED = "#ef4444";
const BLUE = "#3b82f6";

const MONTHS_FR = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Aoû","Sep","Oct","Nov","Déc"];

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } } };

const HR_TYPES = ["conge", "attestation_travail", "releve_emoluments", "document"];

function isHrType(type: string) {
  return HR_TYPES.includes(type);
}

export function HrDashboard({ userName }: { userName: string }) {
  const { data: allDemandes = [], isLoading: loadingReqs } = useMyDemandes();
  const { data: recruitments, isLoading: loadingRecruit } = useRecrutements();

  const demandes = useMemo(
    () => allDemandes.filter((r) => isHrType(r.type_demande)),
    [allDemandes],
  );

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const hrPending = demandes.filter((r) => r.current_step === "a_rh").length;

  const hrPendingBreakdown = useMemo(() => {
    const pending = demandes.filter((r) => r.current_step === "a_rh");
    return {
      conge: pending.filter((r) => r.type_demande === "conge").length,
      attestation: pending.filter((r) => r.type_demande === "attestation_travail").length,
      releve: pending.filter((r) => r.type_demande === "releve_emoluments" || r.type_demande === "document").length,
    };
  }, [demandes]);

  const recruitmentInProgress = (recruitments || []).filter((r: any) => r.statut_recrutement === "en_attente").length;
  const recruitmentApprovedTotal = (recruitments || []).filter((r: any) => r.statut_recrutement === "valide").length;

  const completedThisMonth = useMemo(
    () =>
      demandes.filter((r) => {
        if (r.statut_demande !== "approuvee") return false;
        if (!r.created_at) return false;
        const d = new Date(r.created_at);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      }).length,
    [demandes, currentMonth, currentYear],
  );

  const completedThisMonthBreakdown = useMemo(() => {
    const completed = demandes.filter((r) => {
      if (r.statut_demande !== "approuvee") return false;
      if (!r.created_at) return false;
      const d = new Date(r.created_at);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    return {
      conge: completed.filter((r) => r.type_demande === "conge").length,
      attestation: completed.filter((r) => r.type_demande === "attestation_travail").length,
      releve: completed.filter((r) => r.type_demande === "releve_emoluments" || r.type_demande === "document").length,
    };
  }, [demandes, currentMonth, currentYear]);

  const requestsByType = useMemo(() => {
    let conge = 0, attestation = 0, releve = 0;
    demandes.forEach((r) => {
      if (r.type_demande === "conge") conge += 1;
      else if (r.type_demande === "attestation_travail") attestation += 1;
      else if (r.type_demande === "releve_emoluments" || r.type_demande === "document") releve += 1;
    });
    return [
      { name: "Congés", value: conge, color: ORANGE },
      { name: "Attestation travail", value: attestation, color: BLUE },
      { name: "Relevé d'émoluments", value: releve, color: ORANGE_SOFT },
    ].filter((d) => d.value > 0);
  }, [demandes]);

  const recruitmentByStatus = useMemo(() => {
    let enAttente = 0, valide = 0, refuse = 0;
    (recruitments || []).forEach((r: any) => {
      if (r.statut_recrutement === "en_attente") enAttente += 1;
      else if (r.statut_recrutement === "valide") valide += 1;
      else if (r.statut_recrutement === "refuse") refuse += 1;
    });
    return [
      { name: "En attente", value: enAttente, color: ORANGE },
      { name: "Validés",    value: valide,    color: GREEN },
      { name: "Refusés",    value: refuse,    color: RED },
    ];
  }, [recruitments]);

  const processedTrend = useMemo(() => {
    const buckets: { name: string; value: number; year: number; month: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      buckets.push({ name: MONTHS_FR[d.getMonth()], value: 0, year: d.getFullYear(), month: d.getMonth() });
    }
    demandes.forEach((r) => {
      if (r.statut_demande !== "approuvee") return;
      if (!r.created_at) return;
      const d = new Date(r.created_at);
      const b = buckets.find((x) => x.year === d.getFullYear() && x.month === d.getMonth());
      if (b) b.value += 1;
    });
    return buckets.map(({ name, value }) => ({ name, value }));
  }, [demandes, currentMonth, currentYear]);

  const kpis = [
    {
      title: "Demandes RH à Traiter",
      value: hrPending,
      sub: hrPending > 0 ? "Action requise" : "Tout est traité",
      icon: Inbox,
      urgent: hrPending > 0,
      loading: loadingReqs,
      tooltip: loadingReqs ? null : hrPendingBreakdown,
    },
    {
      title: "Demande d'ajout en cours",
      value: recruitmentInProgress,
      sub: "En attente de décision",
      icon: UserPlus,
      loading: loadingRecruit,
    },
    {
      title: "Demande d'ajout approuvée",
      value: recruitmentApprovedTotal,
      sub: "Total toutes périodes",
      icon: CheckCircle2,
      loading: loadingRecruit,
    },
    {
      title: "Demandes Complétées ce Mois",
      value: completedThisMonth,
      sub: `${MONTHS_FR[currentMonth]} ${currentYear}`,
      icon: FileCheck2,
      loading: loadingReqs,
      tooltip: loadingReqs ? null : completedThisMonthBreakdown,
    },
  ];

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-foreground">Bonjour, {userName}</h1>
        <p className="text-muted-foreground text-lg">Pilotage des demandes RH et du recrutement.</p>
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k, idx) => (
          <motion.div key={idx} variants={item}>
            <KpiCard
              title={k.title}
              value={k.value}
              sub={k.sub}
              icon={k.icon}
              urgent={(k as any).urgent}
              loading={k.loading}
              tooltip={(k as any).tooltip}
            />
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Demandes par Type" description="Répartition des demandes RH reçues" loading={loadingReqs} empty={requestsByType.length === 0} emptyText="Aucune demande pour le moment">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={requestsByType} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3}>
                {requestsByType.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Pipeline Ajout employé" description="Statut des demandes d'ajout employé" loading={loadingRecruit} empty={recruitmentByStatus.every((r) => r.value === 0)} emptyText="Aucune demande d'ajout">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={recruitmentByStatus} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
              <Tooltip cursor={{ fill: "rgba(232, 119, 34, 0.06)" }} contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }} />
              <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Recrutements">
                {recruitmentByStatus.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Évolution des Demandes Traitées" description="Demandes approuvées ou complétées sur 12 mois" loading={loadingReqs} empty={processedTrend.every((b) => b.value === 0)} emptyText="Pas assez de données pour la tendance">
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={processedTrend} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
            <YAxis tick={{ fontSize: 11, fill: "#64748b" }} allowDecimals={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #fed7aa", fontSize: 12 }} />
            <Line type="monotone" dataKey="value" stroke={ORANGE} strokeWidth={3} dot={{ r: 4, fill: ORANGE, strokeWidth: 0 }} activeDot={{ r: 6, fill: ORANGE_LIGHT }} name="Traitées" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

type BreakdownTooltip = { conge: number; attestation: number; releve: number };

function KpiCard({
  title, value, sub, icon: Icon, urgent, loading, tooltip,
}: {
  title: string;
  value: any;
  sub: string;
  icon: any;
  urgent?: boolean;
  loading?: boolean;
  tooltip?: BreakdownTooltip | null;
}) {
  const card = (
    <Card
      data-testid={`card-kpi-${title}`}
      className={`enterprise-shadow rounded-2xl border-none overflow-hidden group hover:shadow-lg transition-all duration-300 cursor-default ${urgent ? "ring-2 ring-orange-300" : ""}`}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between pb-3">
          <p className="text-sm font-medium text-muted-foreground leading-tight">{title}</p>
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${urgent ? "bg-orange-100" : "bg-orange-50"} text-[#E87722] group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {loading ? <Skeleton className="h-9 w-24" /> : (
            <span data-testid={`text-kpi-value-${title}`} className="text-3xl font-bold tracking-tight text-foreground">
              {typeof value === "number" ? value.toLocaleString("fr-FR") : value}
            </span>
          )}
          <span className="text-xs text-muted-foreground">{sub}</span>
        </div>
      </CardContent>
    </Card>
  );

  if (!tooltip) return card;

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
              <span className="text-slate-500">Dem. congé</span>
              <span className="font-bold text-[#E87722]">{tooltip.conge}</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-500">Attestation travail</span>
              <span className="font-bold text-[#E87722]">{tooltip.attestation}</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-slate-500">Relevé d'émoluments</span>
              <span className="font-bold text-[#E87722]">{tooltip.releve}</span>
            </div>
          </div>
        </TooltipContent>
      </UiTooltip>
    </TooltipProvider>
  );
}

function ChartCard({ title, description, loading, empty, emptyText, children }: { title: string; description: string; loading?: boolean; empty?: boolean; emptyText: string; children: React.ReactNode }) {
  return (
    <Card className="enterprise-shadow rounded-2xl border-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-[#E87722]">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-[300px] w-full" /> : empty ? (
          <div className="h-[300px] flex items-center justify-center text-sm text-muted-foreground">{emptyText}</div>
        ) : children}
      </CardContent>
    </Card>
  );
}
