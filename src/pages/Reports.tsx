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
import { DayClosed, Transaction } from "./Index";
import { Button } from "@/components/ui/button";
import { TrendingUp, ArrowLeft, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

const Reports = () => {
  const [closedDays, setClosedDays] = useState<DayClosed[]>(() => {
    const saved = localStorage.getItem("closedDays");
    return saved ? JSON.parse(saved) : [];
  });

  const [filterDate, setFilterDate] = useState<string>("");
  const [filterProveedor, setFilterProveedor] = useState<string>("all");
  const [filterDocumento, setFilterDocumento] = useState<string>("all");
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [selectedDayForExpensive, setSelectedDayForExpensive] = useState<DayClosed | null>(null);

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

  // Filter closed days
  const filteredDays = closedDays.filter((day) => {
    const matchesDate = !filterDate || day.fechaCierre.includes(filterDate);
    
    const matchesProveedor =
      filterProveedor === "all" ||
      day.transactions.some((t) => t.proveedor === filterProveedor);
    
    const matchesDocumento =
      filterDocumento === "all" ||
      day.transactions.some((t) => t.documento === filterDocumento);

    return matchesDate && matchesProveedor && matchesDocumento;
  });

  const toggleExpand = (dayId: string) => {
    setExpandedDay(expandedDay === dayId ? null : dayId);
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString + "T00:00:00");
      return format(date, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
    } catch {
      return dateString;
    }
  };

  // Calculate stats for charts
  const calculateDayStats = (day: DayClosed) => {
    // Provider payments
    const providerPayments = day.transactions.reduce((acc, t) => {
      if (t.documento !== "Reposición" && t.documento !== "Devolución") {
        acc[t.proveedor] = (acc[t.proveedor] || 0) + t.valor;
      }
      return acc;
    }, {} as Record<string, number>);

    const providerData = Object.entries(providerPayments)
      .map(([name, value]) => ({ name: name || "Sin proveedor", value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Document type counts
    const documentCounts = day.transactions.reduce((acc, t) => {
      acc[t.documento] = (acc[t.documento] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const documentData = Object.entries(documentCounts).map(([name, value]) => ({
      name,
      value,
    }));

    // Total spent (excluding reposiciones and devoluciones)
    const totalGastado = day.transactions
      .filter((t) => t.documento !== "Reposición" && t.documento !== "Devolución")
      .reduce((sum, t) => sum + t.valor, 0);

    // Number of reposiciones
    const numReposiciones = day.transactions.filter(
      (t) => t.documento === "Reposición"
    ).length;

    // Most expensive transactions
    const expensiveTransactions = [...day.transactions]
      .filter((t) => t.documento !== "Reposición" && t.documento !== "Devolución")
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 10);

    return {
      providerData,
      documentData,
      totalGastado,
      numReposiciones,
      expensiveTransactions,
    };
  };

  const COLORS = ["#8884d8", "#82ca9d", "#ffc658", "#ff8042", "#0088fe", "#00c49f"];
  
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border p-3 rounded-lg shadow-lg">
          <p className="font-semibold">{payload[0].name}</p>
          <p className="text-primary">
            {typeof payload[0].value === 'number' && payload[0].value < 100
              ? `${payload[0].value} transacciones`
              : formatCurrency(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Reportes - Histórico de Días Cerrados
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Visualiza y analiza el histórico de transacciones por día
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
              <Label htmlFor="filterDate">Buscar por Fecha</Label>
              <Input
                id="filterDate"
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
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

          {(filterDate || filterProveedor !== "all" || filterDocumento !== "all") && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setFilterDate("");
                setFilterProveedor("all");
                setFilterDocumento("all");
              }}
            >
              Limpiar Filtros
            </Button>
          )}
        </Card>

        {/* Days List */}
        <div className="space-y-4">
          {filteredDays.length === 0 ? (
            <Card className="p-12">
              <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">
                  No hay días cerrados
                </h3>
                <p className="text-muted-foreground">
                  {closedDays.length === 0
                    ? "Aún no has cerrado ningún día. Los días cerrados aparecerán aquí."
                    : "No se encontraron resultados con los filtros aplicados."}
                </p>
              </div>
            </Card>
          ) : (
            filteredDays
              .sort((a, b) => b.fechaCierre.localeCompare(a.fechaCierre))
              .map((day) => {
                const isExpanded = expandedDay === day.id;
                const totalTransacciones = day.transactions.length;
                const stats = calculateDayStats(day);

                return (
                  <Card key={day.id} className="overflow-hidden">
                    <div
                      className="p-6 cursor-pointer hover:bg-accent/50 transition-colors"
                      onClick={() => toggleExpand(day.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="text-xl font-bold">
                              {formatDate(day.fechaCierre)}
                            </h3>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Saldo Inicial
                              </p>
                              <p className="text-lg font-semibold">
                                {formatCurrency(day.saldoInicial)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Saldo Final
                              </p>
                              <p className="text-lg font-semibold">
                                {formatCurrency(day.saldoFinal)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm text-muted-foreground">
                                Total Transacciones
                              </p>
                              <p className="text-lg font-semibold">
                                {totalTransacciones}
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
                                  <DialogTitle>Transacciones Más Costosas</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 mt-4">
                                  <div className="bg-muted/50 p-4 rounded-lg">
                                    <p className="text-sm text-muted-foreground">Total Gastado en el Día</p>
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
                        {/* Transactions Table */}
                        <div className="mt-6">
                          <h4 className="font-semibold mb-4 flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Transacciones del Día ({totalTransacciones})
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
                                {day.transactions.map((transaction) => (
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
                                ))}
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

export default Reports;
