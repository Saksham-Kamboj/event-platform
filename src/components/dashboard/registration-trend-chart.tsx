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
  title?: string;
  description?: string;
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
export function RegistrationTrendChart({
  data,
  title = "Registration trend",
  description = "Daily registrations over the last 30 days",
}: Readonly<Props>) {
  /** Returns whether registrations meets the required condition. */
  const hasRegistrations = data.some((item) => item.registrations > 0);
  const totalInWindow = data.reduce((sum, item) => sum + item.registrations, 0);
  const peakEntry = data.reduce(
    (best, item) => (item.registrations > best.registrations ? item : best),
    data[0] ?? { date: "", registrations: 0 },
  );
  const dailyAverage = data.length > 0 ? totalInWindow / data.length : 0;

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {hasRegistrations ? (
          <>
            <ChartContainer
              config={chartConfig}
              className="h-56 w-full sm:h-64"
              aria-label={description}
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
            <dl
              aria-label="30-day registration summary"
              className="grid grid-cols-1 gap-2 border-t pt-2.5 text-sm sm:grid-cols-3"
            >
              <div>
                <dt className="text-muted-foreground">30-day total</dt>
                <dd className="font-semibold">
                  {totalInWindow.toLocaleString("en-IN")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Daily average</dt>
                <dd className="font-semibold">{dailyAverage.toFixed(1)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Peak day</dt>
                <dd className="font-semibold">
                  {peakEntry.registrations.toLocaleString("en-IN")}
                  {peakEntry.date ? ` (${formatDay(peakEntry.date)})` : ""}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <div className="flex h-48 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground sm:h-56">
            No registrations in the last 30 days.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
