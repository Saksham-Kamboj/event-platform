"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

import { formatDate } from "@/lib/utils";

type Props = {
  data: { date: string; registrations: number }[];
};

const chartConfig = {
  registrations: {
    label: "Registrations",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

/** Converts or formats day for its consumer. */
function formatDay(value: string) {
  return formatDate(`${value}T00:00:00+05:30`);
}

/** Renders the registration trend chart component. */
export function RegistrationTrendChart({ data }: Readonly<Props>) {
  /** Returns whether registrations meets the required condition. */
  const hasRegistrations = data.some((item) => item.registrations > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Registration trend</CardTitle>
        <CardDescription>
          Daily registrations over the last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hasRegistrations ? (
          <ChartContainer
            config={chartConfig}
            className="h-70 w-full"
            aria-label="Daily registrations over the last 30 days"
          >
            <AreaChart data={data} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                tickFormatter={formatDay}
              />
              <YAxis allowDecimals={false} width={32} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => formatDay(String(value))}
                  />
                }
              />
              <Area
                dataKey="registrations"
                type="monotone"
                stroke="var(--color-registrations)"
                fill="var(--color-registrations)"
                fillOpacity={0.15}
              />
            </AreaChart>
          </ChartContainer>
        ) : (
          <div className="flex h-70 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            No registrations in the last 30 days.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
