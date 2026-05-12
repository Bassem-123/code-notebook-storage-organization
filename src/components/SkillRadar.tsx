"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";

export type Skills = {
  reading: number;
  writing: number;
  listening: number;
  speaking: number;
};

export function SkillRadar({ skills }: { skills: Skills }) {
  const data = [
    { skill: "Reading", value: skills.reading },
    { skill: "Writing", value: skills.writing },
    { skill: "Listening", value: skills.listening },
    { skill: "Speaking", value: skills.speaking },
  ];
  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgba(255,255,255,0.08)" />
          <PolarAngleAxis
            dataKey="skill"
            tick={{ fill: "#e6e8eb", fontSize: 11, fontFamily: "var(--font-mono)" }}
          />
          <PolarRadiusAxis
            domain={[0, 100]}
            tick={{ fill: "#8a8f98", fontSize: 9, fontFamily: "var(--font-mono)" }}
            stroke="rgba(255,255,255,0.08)"
            tickCount={5}
          />
          <Radar
            dataKey="value"
            stroke="#22d3ee"
            fill="#22d3ee"
            fillOpacity={0.18}
            strokeWidth={2}
            isAnimationActive
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
