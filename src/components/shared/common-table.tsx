import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type CommonTableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  cellClassName?: string;
};

type CommonTableProps<T> = {
  rows: readonly T[];
  columns: readonly CommonTableColumn<T>[];
  getRowKey: (row: T) => string;
  emptyMessage: string;
};

export function CommonTable<T>({
  rows,
  columns,
  getRowKey,
  emptyMessage,
}: CommonTableProps<T>) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          {columns.map((column) => (
            <TableHead
              key={column.id}
              className={
                column.id === "actions" ? "w-28 text-right" : undefined
              }
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length > 0 ? (
          rows.map((row, index) => (
            <TableRow key={getRowKey(row)}>
              <TableCell className="text-muted-foreground tabular-nums">
                {index + 1}
              </TableCell>
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  className={cn(
                    column.id === "actions" && "text-right",
                    column.cellClassName,
                  )}
                >
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell
              colSpan={columns.length + 1}
              className="h-24 text-center text-muted-foreground"
            >
              {emptyMessage}
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
