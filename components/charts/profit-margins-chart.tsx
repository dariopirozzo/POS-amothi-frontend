"use client";

import { Doughnut } from "react-chartjs-2";

import "@/components/charts/chart-setup";

type ProfitMarginsChartProps = {
  labels: string[];
  values: number[];
};

export function ProfitMarginsChart({ labels, values }: ProfitMarginsChartProps) {
  return (
    <Doughnut
      data={{
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: ["#2F80ED", "#27AE60", "#F2C94C", "#56CCF2", "#9B51E0"],
            borderWidth: 0,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        cutout: "65%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
            },
          },
        },
      }}
    />
  );
}
