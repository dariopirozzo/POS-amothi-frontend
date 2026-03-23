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
            label: "Ventas",
            data: values,
            borderColor: "#00BFA5",
            backgroundColor: "rgba(0, 191, 165, 0.16)",
            fill: true,
            pointBackgroundColor: "#00897B",
            pointBorderColor: "#ffffff",
            pointHoverRadius: 5,
            pointRadius: 3,
            tension: 0.38,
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
