import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DayClosed } from "./Index";
import { Button } from "@/components/ui/button";
import { TrendingUp, ArrowLeft, DollarSign } from "lucide-react";
import { format, startOfWeek, endOfWeek, isWithinInterval, parseISO } from "date-fns";
import { es } from "date-fns/locale";

interface WeekReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  days: DayClosed[];
  totalSaldoInicial: number;
  totalSaldoFinal: number;
  totalTransactions: number;
  totalGastado: number;
}

const WeeklyReports = () => {
  const [closedDays, setClosedDays] = useState<DayClosed[]>(() => {
    const saved = localStorage.getItem("closedDays");
    return saved ? JSON.parse(saved) : [];
  });

  const [filterWeek, setFilterWeek] = useState<string>("");
  const [filterProveedor, setFilterProveedor] = useState<string>("all");
  const [filterDocumento, setFilterDocumento] = useState<string>("all");
  const [expandedWeek, setExpandedWeek] = useState<string | null>(null);

  // Get unique proveedores and documentos for filters
  const allProveedores = Array.from(
    new Set(
      closedDays.flatMap((day) =>
        day.transactions.map((t) => t.proveedor).filter(Boolean)
      )
    )
  );

  const documentTypes = [
    "Factura",
    "Reposición",
    "Nota de Venta",
    "Doc. no Autorizado",
    "Devolución",
  ];

  // Group days by week
  const groupByWeek = (): WeekReport[] => {
    const weekMap = new Map<string, DayClosed[]>();

    closedDays.forEach((day) => {
      try {
        const date = parseISO(day.fechaCierre);
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
        const weekKey = `${format(weekStart, "yyyy-MM-dd")}_${format(weekEnd, "yyyy-MM-dd")}`;

        if (!weekMap.has(weekKey)) {
          weekMap.set(weekKey, []);
        }
        weekMap.get(weekKey)!.push(day);
      } catch (error) {
        console.error("Error parsing date:", day.fechaCierre, error);
      }
    });

    return Array.from(weekMap.entries()).map(([weekKey, days]) => {
      const [weekStart, weekEnd] = weekKey.split("_");
      const allTransactions = days.flatMap((d) => d.transactions);

      const totalGastado = allTransactions
        .filter((t) => t.documento !== "Reposición" && t.documento !== "Devolución")
        .reduce((sum, t) => sum + t.valor, 0);

      const firstDay = days.sort((a, b) => a.fechaCierre.localeCompare(b.fechaCierre))[0];
      const lastDay = days.sort((a, b) => b.fechaCierre.localeCompare(a.fechaCierre))[0];

      return {
        id: weekKey,
        weekStart,
        weekEnd,
        days: days.sort((a, b) => a.fechaCierre.localeCompare(b.fechaCierre)),
        totalSaldoInicial: firstDay?.saldoInicial || 0,
        totalSaldoFinal: lastDay?.saldoFinal || 0,
        totalTransactions: allTransactions.length,
        totalGastado,
      };
    });
  };

  const weekReports = groupByWeek();

  // Filter weeks
  const filteredWeeks = weekReports.filter((week) => {
    if (filterWeek) {
      try {
        const filterDate = parseISO(filterWeek);
        const weekStartDate = parseISO(week.weekStart);
        const weekEndDate = parseISO(week.weekEnd);
        const isInWeek = isWithinInterval(filterDate, {
          start: weekStartDate,
          end: weekEndDate,
        });
        if (!isInWeek) return false;
      } catch {
        return false;
      }
    }

    const allTransactions = week.days.flatMap((d) => d.transactions);

    const matchesProveedor =
      filterProveedor === "all" ||
      allTransactions.some((t) => t.proveedor === filterProveedor);

    const matchesDocumento =
      filterDocumento === "all" ||
      allTransactions.some((t) => t.documento === filterDocumento);

    return matchesProveedor && matchesDocumento;
  });

  const toggleExpand = (weekId: string) => {
    setExpandedWeek(expandedWeek === weekId ? null : weekId);
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    try {
      const date = parseISO(dateString);
      return format(date, "d 'de' MMMM 'de' yyyy", { locale: es });
    } catch {
      return dateString;
    }
  };

  const formatWeekRange = (weekStart: string, weekEnd: string) => {
    try {
      const start = parseISO(weekStart);
      const end = parseISO(weekEnd);
      return `${format(start, "d MMM", { locale: es })} - ${format(end, "d MMM yyyy", { locale: es })}`;
    } catch {
      return `${weekStart} - ${weekEnd}`;
    }
  };

  // Calculate stats for a week
  const calculateWeekStats = (week: WeekReport) => {
    const allTransactions = week.days.flatMap((d) => d.transactions);

    const totalGastado = allTransactions
      .filter((t) => t.documento !== "Reposición" && t.documento !== "Devolución")
      .reduce((sum, t) => sum + t.valor, 0);

    const numReposiciones = allTransactions.filter(
      (t) => t.documento === "Reposición"
    ).length;

    const expensiveTransactions = [...allTransactions]
      .filter((t) => t.documento !== "Reposición" && t.documento !== "Devolución")
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 10);

    return {
      totalGastado,
      numReposiciones,
      expensiveTransactions,
    };
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Reportes Semanales
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Visualiza y analiza el histórico de transacciones por semana
              </p>
            </div>
            <Link to="/">
              <Button variant="outline" size="lg">
                <ArrowLeft className="mr-2 h-5 w-5" />
                Volver al Inicio
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Filters Card */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-xl font-semibold">Filtros</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="filterWeek">Buscar por Fecha</Label>
              <Input
                id="filterWeek"
                type="date"
                value={filterWeek}
                onChange={(e) => setFilterWeek(e.target.value)}
                placeholder="Seleccionar fecha"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="filterProveedor">Proveedor</Label>
              <Select value={filterProveedor} onValueChange={setFilterProveedor}>
                <SelectTrigger id="filterProveedor">
                  <SelectValue placeholder="Todos los proveedores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los proveedores</SelectItem>
                  {allProveedores.map((proveedor) => (
                    <SelectItem key={proveedor} value={proveedor}>
                      {proveedor}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filterDocumento">Tipo de Documento</Label>
              <Select value={filterDocumento} onValueChange={setFilterDocumento}>
                <SelectTrigger id="filterDocumento">
                  <SelectValue placeholder="Todos los documentos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los documentos</SelectItem>
                  {documentTypes.map((doc) => (
                    <SelectItem key={doc} value={doc}>
                      {doc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {(filterWeek || filterProveedor !== "all" || filterDocumento !== "all") && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setFilterWeek("");
                setFilterProveedor("all");
                setFilterDocumento("all");
              }}
            >
              Limpiar Filtros
            </Button>
          )}
        </Card>

        {/* Weeks List */}
        <div className="space-y-4">
          {filteredWeeks.length === 0 ? (
            <Card className="p-12">
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">
                  No hay semanas cerradas
                </h3>
                <p className="text-muted-foreground">
                  {weekReports.length === 0
                    ? "Aún no hay días cerrados para generar reportes semanales."
                    : "No se encontraron resultados con los filtros aplicados."}
                </p>
              </div>
            </Card>
          ) : (
            filteredWeeks
              .sort((a, b) => b.weekStart.localeCompare(a.weekStart))
              .map((week) => {
                const isExpanded = expandedWeek === week.id;
                const stats = calculateWeekStats(week);

                return (
                  <Card key={week.id} className="overflow-hidden">
                    <div
                      className="p-6 cursor-pointer hover:bg-accent/50 transition-colors"
                      onClick={() => toggleExpand(week.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold">
                              Semana: {formatWeekRange(week.weekStart, week.weekEnd)}
                            </h3>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Saldo Inicial
                              </p>
                              <p className="text-lg font-semibold">
                                {formatCurrency(week.totalSaldoInicial)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Saldo Final
                              </p>
                              <p className="text-lg font-semibold">
                                {formatCurrency(week.totalSaldoFinal)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Días Cerrados
                              </p>
                              <p className="text-lg font-semibold">
                                {week.days.length}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Total Transacciones
                              </p>
                              <p className="text-lg font-semibold">
                                {week.totalTransactions}
                              </p>
                            </div>
                            <Dialog>
                              <DialogTrigger asChild>
                                <div className="space-y-1 cursor-pointer hover:bg-accent/50 p-2 rounded-lg transition-colors">
                                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                                    <DollarSign className="h-3 w-3" />
                                    Total Gastado
                                  </p>
                                  <p className="text-lg font-semibold text-destructive">
                                    {formatCurrency(stats.totalGastado)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">Click para detalles</p>
                                </div>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Transacciones Más Costosas de la Semana</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 mt-4">
                                  <div className="bg-muted/50 p-4 rounded-lg">
                                    <p className="text-sm text-muted-foreground">Total Gastado en la Semana</p>
                                    <p className="text-2xl font-bold text-destructive">
                                      {formatCurrency(stats.totalGastado)}
                                    </p>
                                  </div>
                                  <div className="space-y-2">
                                    <h4 className="font-semibold">Top 10 Transacciones</h4>
                                    {stats.expensiveTransactions.map((transaction, idx) => (
                                      <div
                                        key={transaction.id}
                                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50"
                                      >
                                        <div className="flex items-center gap-3 flex-1">
                                          <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                                            {idx + 1}
                                          </div>
                                          <div>
                                            <p className="font-semibold">{transaction.proveedor || "Sin proveedor"}</p>
                                            <p className="text-sm text-muted-foreground">
                                              {transaction.documento} - {transaction.numeroDocumento}
                                            </p>
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <p className="text-lg font-bold text-destructive">
                                            {formatCurrency(transaction.valor)}
                                          </p>
                                          <p className="text-xs text-muted-foreground">
                                            {transaction.pagadoPor}
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          className="ml-4"
                        >
                          {isExpanded ? "Ocultar" : "Ver Detalles"}
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border p-6 bg-muted/30 space-y-6">
                        {/* Days in Week */}
                        <div>
                          <h4 className="font-semibold mb-4 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Días de la Semana ({week.days.length})
                          </h4>
                          <div className="space-y-3">
                            {week.days.map((day) => (
                              <Card key={day.id} className="p-4">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <h5 className="font-semibold">{formatDate(day.fechaCierre)}</h5>
                                    <p className="text-sm text-muted-foreground">
                                      {day.transactions.length} transacciones
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-sm text-muted-foreground">Saldo Final</p>
                                    <p className="font-semibold">{formatCurrency(day.saldoFinal)}</p>
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>
                        </div>

                        {/* All Transactions */}
                        <div className="mt-6">
                          <h4 className="font-semibold mb-4 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Todas las Transacciones de la Semana ({week.totalTransactions})
                          </h4>
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b text-sm">
                                  <th className="text-left p-2">Fecha</th>
                                  <th className="text-left p-2">Proveedor</th>
                                  <th className="text-left p-2">Documento</th>
                                  <th className="text-left p-2">Número</th>
                                  <th className="text-right p-2">Valor</th>
                                  <th className="text-right p-2">Saldo</th>
                                  <th className="text-left p-2">Pagado por</th>
                                </tr>
                              </thead>
                              <tbody>
                                {week.days.flatMap((day) =>
                                  day.transactions.map((transaction) => (
                                    <tr
                                      key={transaction.id}
                                      className="border-b text-sm hover:bg-accent/50"
                                    >
                                      <td className="p-2">{transaction.fecha}</td>
                                      <td className="p-2">{transaction.proveedor || "-"}</td>
                                      <td className="p-2">{transaction.documento}</td>
                                      <td className="p-2">{transaction.numeroDocumento}</td>
                                      <td className="p-2 text-right font-medium">
                                        {formatCurrency(transaction.valor)}
                                      </td>
                                      <td className="p-2 text-right font-semibold">
                                        {formatCurrency(transaction.saldo)}
                                      </td>
                                      <td className="p-2">{transaction.pagadoPor}</td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
          )}
        </div>
      </main>
    </div>
  );
};

export default WeeklyReports;
