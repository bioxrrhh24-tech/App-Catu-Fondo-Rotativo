import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { TransactionForm } from "@/components/TransactionForm";
import { TransactionsTable } from "@/components/TransactionsTable";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Calendar, FileText } from "lucide-react";

export interface Transaction {
  id: string;
  fecha: string;
  proveedor: string;
  documento: "Factura" | "Reposición" | "Nota de Venta" | "Doc. no Autorizado" | "Devolución";
  numeroDocumento: string;
  valor: number;
  saldo: number;
  pagadoPor: string;
}

export interface DayClosed {
  id: string;
  fechaCierre: string;
  saldoInicial: number;
  saldoFinal: number;
  transactions: Transaction[];
  notaVentaCounter: number;
  docNoAutorizadoCounter: number;
}

const Index = () => {
  const [saldoInicial, setSaldoInicial] = useState<number>(300);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notaVentaCounter, setNotaVentaCounter] = useState<number>(1);
  const [docNoAutorizadoCounter, setDocNoAutorizadoCounter] = useState<number>(1);
  const [closedDays, setClosedDays] = useState<DayClosed[]>([]);

  // Load data from localStorage
  useEffect(() => {
    const savedSaldo = localStorage.getItem("saldoInicial");
    const savedTransactions = localStorage.getItem("transactions");
    const savedNotaVentaCounter = localStorage.getItem("notaVentaCounter");
    const savedDocNoAutorizadoCounter = localStorage.getItem("docNoAutorizadoCounter");
    const savedClosedDays = localStorage.getItem("closedDays");

    if (savedSaldo) setSaldoInicial(Number(savedSaldo));
    if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    if (savedNotaVentaCounter) setNotaVentaCounter(Number(savedNotaVentaCounter));
    if (savedDocNoAutorizadoCounter) setDocNoAutorizadoCounter(Number(savedDocNoAutorizadoCounter));
    if (savedClosedDays) setClosedDays(JSON.parse(savedClosedDays));
  }, []);

  // Save saldo inicial to localStorage
  useEffect(() => {
    localStorage.setItem("saldoInicial", saldoInicial.toString());
  }, [saldoInicial]);

  // Save transactions to localStorage
  useEffect(() => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
  }, [transactions]);

  // Save counters to localStorage
  useEffect(() => {
    localStorage.setItem("notaVentaCounter", notaVentaCounter.toString());
    localStorage.setItem("docNoAutorizadoCounter", docNoAutorizadoCounter.toString());
  }, [notaVentaCounter, docNoAutorizadoCounter]);

  // Save closed days to localStorage
  useEffect(() => {
    localStorage.setItem("closedDays", JSON.stringify(closedDays));
  }, [closedDays]);

  const calculateSaldo = (
    previousSaldo: number,
    valor: number,
    documento: Transaction["documento"]
  ): number => {
    if (documento === "Reposición") {
      return previousSaldo + valor;
    } else if (documento === "Devolución") {
      return previousSaldo + valor;
    } else {
      return previousSaldo - valor;
    }
  };

  const addTransaction = (transaction: Omit<Transaction, "id" | "saldo">) => {
    const previousSaldo =
      transactions.length > 0
        ? transactions[transactions.length - 1].saldo
        : saldoInicial;

    const newSaldo = calculateSaldo(previousSaldo, transaction.valor, transaction.documento);

    const newTransaction: Transaction = {
      ...transaction,
      id: Date.now().toString(),
      saldo: newSaldo,
    };

    setTransactions([...transactions, newTransaction]);
    toast.success("Transacción agregada correctamente");
  };

  const deleteTransaction = (id: string) => {
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) return;

    const newTransactions = [...transactions];
    newTransactions.splice(index, 1);

    // Recalculate saldo for all subsequent transactions
    for (let i = index; i < newTransactions.length; i++) {
      const previousSaldo = i === 0 ? saldoInicial : newTransactions[i - 1].saldo;
      newTransactions[i].saldo = calculateSaldo(
        previousSaldo,
        newTransactions[i].valor,
        newTransactions[i].documento
      );
    }

    setTransactions(newTransactions);
    toast.success("Transacción eliminada");
  };

  const editTransaction = (id: string, updatedTransaction: Omit<Transaction, "id" | "saldo">) => {
    const index = transactions.findIndex(t => t.id === id);
    if (index === -1) return;

    const newTransactions = [...transactions];
    
    // Update the transaction
    newTransactions[index] = {
      ...newTransactions[index],
      ...updatedTransaction,
    };

    // Recalculate saldo for this and all subsequent transactions
    for (let i = index; i < newTransactions.length; i++) {
      const previousSaldo = i === 0 ? saldoInicial : newTransactions[i - 1].saldo;
      newTransactions[i].saldo = calculateSaldo(
        previousSaldo,
        newTransactions[i].valor,
        newTransactions[i].documento
      );
    }

    setTransactions(newTransactions);
    toast.success("Transacción actualizada");
  };

  const closeDay = () => {
    if (transactions.length === 0) {
      toast.error("No hay transacciones para cerrar el día");
      return;
    }

    const now = new Date();
    const fechaCierre = now.toISOString().split('T')[0];
    
    const saldoFinal = transactions.length > 0 
      ? transactions[transactions.length - 1].saldo 
      : saldoInicial;

    const dayData: DayClosed = {
      id: Date.now().toString(),
      fechaCierre,
      saldoInicial,
      saldoFinal,
      transactions: [...transactions],
      notaVentaCounter,
      docNoAutorizadoCounter,
    };

    // Add to closed days history
    setClosedDays([...closedDays, dayData]);

    // Reset current day
    setTransactions([]);
    setSaldoInicial(300);
    setNotaVentaCounter(1);
    setDocNoAutorizadoCounter(1);

    toast.success("Día cerrado correctamente. Los datos se guardaron en el histórico.");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Catú - Fondo Rotativo</h1>
              <p className="text-sm text-muted-foreground mt-1">Sistema de gestión de pagos a proveedores</p>
            </div>
            <div className="flex gap-3">
              <Link to="/reportes">
                <Button variant="outline" size="lg">
                  <FileText className="mr-2 h-5 w-5" />
                  Reportes Diarios
                </Button>
              </Link>
              <Link to="/reportes-semanales">
                <Button variant="outline" size="lg">
                  <Calendar className="mr-2 h-5 w-5" />
                  Reportes Semanales
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2 flex-1">
                <Label htmlFor="saldoInicial" className="text-base font-semibold">
                  Saldo Inicial del Día
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">$</span>
                  <Input
                    id="saldoInicial"
                    type="number"
                    value={saldoInicial}
                    onChange={(e) => setSaldoInicial(Number(e.target.value))}
                    className="max-w-xs"
                    step="0.01"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  Saldo actual: <span className="font-semibold text-foreground">
                    ${transactions.length > 0 ? transactions[transactions.length - 1].saldo.toFixed(2) : saldoInicial.toFixed(2)}
                  </span>
                </p>
              </div>
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="destructive" 
                    size="lg"
                    className="ml-4"
                    disabled={transactions.length === 0}
                  >
                    <Calendar className="mr-2 h-5 w-5" />
                    Cerrar Día
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>¿Estás seguro de cerrar el día?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta acción guardará todas las transacciones del día en el histórico y reseteará
                      el sistema para comenzar un nuevo día. Los datos se mantendrán guardados permanentemente
                      en el módulo de Reportes.
                      <br /><br />
                      <strong>Transacciones registradas:</strong> {transactions.length}
                      <br />
                      <strong>Saldo final:</strong> ${transactions.length > 0 ? transactions[transactions.length - 1].saldo.toFixed(2) : saldoInicial.toFixed(2)}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={closeDay}>
                      Cerrar Día
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Nueva Transacción</h2>
          <TransactionForm
            onSubmit={addTransaction}
            notaVentaCounter={notaVentaCounter}
            setNotaVentaCounter={setNotaVentaCounter}
            docNoAutorizadoCounter={docNoAutorizadoCounter}
            setDocNoAutorizadoCounter={setDocNoAutorizadoCounter}
          />
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Registro de Transacciones</h2>
          <TransactionsTable
            transactions={transactions}
            onDelete={deleteTransaction}
            onEdit={editTransaction}
            notaVentaCounter={notaVentaCounter}
            setNotaVentaCounter={setNotaVentaCounter}
            docNoAutorizadoCounter={docNoAutorizadoCounter}
            setDocNoAutorizadoCounter={setDocNoAutorizadoCounter}
          />
        </Card>
      </main>
    </div>
  );
};

export default Index;
