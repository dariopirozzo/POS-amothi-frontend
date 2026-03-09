"use client";

import { Line } from "react-chartjs-2";

import "@/components/charts/chart-setup";

type SalesLineChartProps = {
  labels: string[];
  values: number[];
};

export function SalesLineChart({ labels, values }: SalesLineChartProps) {
  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: "Sales",
            data: values,
            borderColor: "#2F80ED",
            backgroundColor: "rgba(47, 128, 237, 0.15)",
            fill: true,
            tension: 0.35,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
          },
          y: {
            grid: {
              color: "rgba(148, 163, 184, 0.2)",
            },
          },
        },
      }}
    />
  );
}
