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
            label: "Productos más vendidos",
            data: values,
            backgroundColor: ["#00BFA5", "#455A64", "#FFB300", "#00A393", "#7A8B84"],
            borderRadius: 14,
            borderSkipped: false,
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
            ticks: {
              color: "#6D7B74",
            },
          },
          y: {
            grid: {
              color: "rgba(69, 90, 100, 0.12)",
            },
            ticks: {
              color: "#6D7B74",
            },
          },
        },
      }}
    />
  );
}
