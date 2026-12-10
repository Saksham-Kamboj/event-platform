import type { ReactNode } from "react";
import { TableRowActions } from "@/components/shared/table-row-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
  rowActions?: (row: T) => ReactNode;
  emptyMessage: string;
};

/** Renders the common table component. */
export function CommonTable<T>({
  rows,
  columns,
  getRowKey,
  rowActions,
  emptyMessage,
}: Readonly<CommonTableProps<T>>) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          {columns.map((column) => (
            <TableHead key={column.id}>{column.header}</TableHead>
          ))}
          {rowActions && (
            <TableHead className="w-12 text-right">Actions</TableHead>
          )}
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
                <TableCell key={column.id} className={column.cellClassName}>
                  {column.cell(row)}
                </TableCell>
              ))}
              {rowActions && (
                <TableCell className="w-12 text-right">
                  <TableRowActions rowId={getRowKey(row)}>
                    {rowActions(row)}
                  </TableRowActions>
                </TableCell>
              )}
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell
              colSpan={columns.length + (rowActions ? 2 : 1)}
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
