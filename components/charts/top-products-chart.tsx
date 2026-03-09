"use client";

import { Bar } from "react-chartjs-2";

import "@/components/charts/chart-setup";

type TopProductsChartProps = {
  labels: string[];
  values: number[];
};

export function TopProductsChart({ labels, values }: TopProductsChartProps) {
  return (
    <Bar
      data={{
        labels,
        datasets: [
          {
            label: "Top products",
            data: values,
            backgroundColor: ["#2F80ED", "#27AE60", "#F2C94C", "#56CCF2", "#6FCF97"],
            borderRadius: 10,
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
