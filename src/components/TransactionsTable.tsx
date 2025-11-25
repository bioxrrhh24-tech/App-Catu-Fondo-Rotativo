import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Pencil, Trash2 } from "lucide-react";
import { Transaction } from "@/pages/Index";
import { TransactionForm } from "./TransactionForm";

interface TransactionsTableProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onEdit: (id: string, transaction: Omit<Transaction, "id" | "saldo">) => void;
  notaVentaCounter: number;
  setNotaVentaCounter: (value: number) => void;
  docNoAutorizadoCounter: number;
  setDocNoAutorizadoCounter: (value: number) => void;
}

export function TransactionsTable({
  transactions,
  onDelete,
  onEdit,
  notaVentaCounter,
  setNotaVentaCounter,
  docNoAutorizadoCounter,
  setDocNoAutorizadoCounter,
}: TransactionsTableProps) {
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleEdit = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsDialogOpen(true);
  };

  const handleEditSubmit = (updatedTransaction: Omit<Transaction, "id" | "saldo">) => {
    if (editingTransaction) {
      onEdit(editingTransaction.id, updatedTransaction);
      setIsDialogOpen(false);
      setEditingTransaction(null);
    }
  };

  if (transactions.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No hay transacciones registradas
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Número de Documento</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
              <TableHead>Pagado por</TableHead>
              <TableHead className="w-[100px]">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => (
              <TableRow key={transaction.id}>
                <TableCell className="whitespace-nowrap">{transaction.fecha}</TableCell>
                <TableCell>{transaction.proveedor || "-"}</TableCell>
                <TableCell>{transaction.documento}</TableCell>
                <TableCell>{transaction.numeroDocumento}</TableCell>
                <TableCell className="text-right font-medium">
                  ${transaction.valor.toFixed(2)}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  ${transaction.saldo.toFixed(2)}
                </TableCell>
                <TableCell>{transaction.pagadoPor}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(transaction)}
                      className="h-8 w-8"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(transaction.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Editar Transacción</DialogTitle>
          </DialogHeader>
          {editingTransaction && (
            <TransactionForm
              onSubmit={handleEditSubmit}
              notaVentaCounter={notaVentaCounter}
              setNotaVentaCounter={setNotaVentaCounter}
              docNoAutorizadoCounter={docNoAutorizadoCounter}
              setDocNoAutorizadoCounter={setDocNoAutorizadoCounter}
              initialData={{
                fecha: editingTransaction.fecha,
                proveedor: editingTransaction.proveedor,
                documento: editingTransaction.documento,
                numeroDocumento: editingTransaction.numeroDocumento,
                valor: editingTransaction.valor,
                pagadoPor: editingTransaction.pagadoPor,
              }}
              isEditing
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
