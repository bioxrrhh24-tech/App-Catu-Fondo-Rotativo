import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ComboboxEditable } from "@/components/ComboboxEditable";
import { Transaction } from "@/pages/Index";

const DOCUMENT_TYPES: Transaction["documento"][] = [
  "Factura",
  "Reposición",
  "Nota de Venta",
  "Doc. no Autorizado",
  "Devolución",
];

interface TransactionFormProps {
  onSubmit: (transaction: Omit<Transaction, "id" | "saldo">) => void;
  notaVentaCounter: number;
  setNotaVentaCounter: (value: number) => void;
  docNoAutorizadoCounter: number;
  setDocNoAutorizadoCounter: (value: number) => void;
  initialData?: Omit<Transaction, "id" | "saldo">;
  isEditing?: boolean;
}

export function TransactionForm({
  onSubmit,
  notaVentaCounter,
  setNotaVentaCounter,
  docNoAutorizadoCounter,
  setDocNoAutorizadoCounter,
  initialData,
  isEditing = false,
}: TransactionFormProps) {
  const getDefaultDate = () => {
    const date = new Date();
    // Adjust to Quito timezone (UTC-5)
    const quitoOffset = -5 * 60;
    const localOffset = date.getTimezoneOffset();
    const quitoTime = new Date(date.getTime() + (localOffset - quitoOffset) * 60000);
    return quitoTime.toISOString().split("T")[0];
  };

  const [fecha, setFecha] = useState(initialData?.fecha || getDefaultDate());
  const [proveedor, setProveedor] = useState(initialData?.proveedor || "");
  const [documento, setDocumento] = useState<Transaction["documento"]>(
    initialData?.documento || "Factura"
  );
  const [numeroDocumento, setNumeroDocumento] = useState(initialData?.numeroDocumento || "");
  const [valor, setValor] = useState(initialData?.valor?.toString() || "");
  const [pagadoPor, setPagadoPor] = useState(initialData?.pagadoPor || "");

  useEffect(() => {
    if (documento === "Nota de Venta" && !isEditing) {
      const formatted = String(notaVentaCounter).padStart(15, "0");
      setNumeroDocumento(`000-000-${formatted}`);
    } else if (documento === "Doc. no Autorizado" && !isEditing) {
      const formatted = String(docNoAutorizadoCounter).padStart(11, "0");
      setNumeroDocumento(`000-000-${formatted}`);
    } else if (documento === "Reposición" && !isEditing) {
      setNumeroDocumento("");
    }
  }, [documento, notaVentaCounter, docNoAutorizadoCounter, isEditing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!fecha || !valor) {
      return;
    }

    if (documento === "Reposición") {
      if (!pagadoPor) return;
    } else {
      if (!proveedor || !numeroDocumento || !pagadoPor) return;
    }

    const transaction: Omit<Transaction, "id" | "saldo"> = {
      fecha,
      proveedor: documento === "Reposición" ? "" : proveedor,
      documento,
      numeroDocumento: documento === "Reposición" ? pagadoPor : numeroDocumento,
      valor: Number(valor),
      pagadoPor,
    };

    onSubmit(transaction);

    if (!isEditing) {
      if (documento === "Nota de Venta") {
        setNotaVentaCounter(notaVentaCounter + 1);
      } else if (documento === "Doc. no Autorizado") {
        setDocNoAutorizadoCounter(docNoAutorizadoCounter + 1);
      }

      // Reset form
      setFecha(getDefaultDate());
      setProveedor("");
      setDocumento("Factura");
      setNumeroDocumento("");
      setValor("");
      setPagadoPor("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-2">
          <Label htmlFor="fecha">Fecha</Label>
          <Input
            id="fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
          />
        </div>

        {documento !== "Reposición" && (
          <div className="space-y-2">
            <Label htmlFor="proveedor">Proveedor</Label>
            <ComboboxEditable
              value={proveedor}
              onChange={setProveedor}
              storageKey="proveedores"
              placeholder="Seleccionar proveedor..."
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="documento">Documento</Label>
          <ComboboxEditable
            value={documento}
            onChange={(value) => setDocumento(value as Transaction["documento"])}
            storageKey="documento"
            placeholder="Seleccionar documento..."
            fixedOptions={DOCUMENT_TYPES}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="numeroDocumento">
            {documento === "Reposición" ? "Reposición de" : "Número de Documento"}
          </Label>
          <Input
            id="numeroDocumento"
            value={numeroDocumento}
            onChange={(e) => setNumeroDocumento(e.target.value)}
            required={documento !== "Reposición"}
            disabled={documento === "Reposición"}
            placeholder={documento === "Reposición" ? "Auto" : "Número de documento"}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="valor">Valor</Label>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">$</span>
            <Input
              id="valor"
              type="number"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              step="0.01"
              required
              className="flex-1"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pagadoPor">Pagado por</Label>
          <ComboboxEditable
            value={pagadoPor}
            onChange={setPagadoPor}
            storageKey="empleados"
            placeholder="Seleccionar empleado..."
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit">{isEditing ? "Actualizar" : "Agregar Transacción"}</Button>
      </div>
    </form>
  );
}
