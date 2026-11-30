import type { Department } from "@/lib/data/catalog";
import type { Recipe } from "@/lib/data/learning";
import { labGuides } from "@/lib/data/lab-guides";
import type { ToneName } from "@/lib/tones";

export const recipeTopics = ["Circuits", "Robotics", "Sensors & IoT", "Digital logic"] as const;
export type RecipeTopic = (typeof recipeTopics)[number];
export const recipeLevels: readonly Recipe["level"][] = ["Beginner", "Intermediate", "Advanced"];

const topicBySlug: Record<string, RecipeTopic> = {
  "obstacle-avoiding-robot": "Robotics",
  "iot-energy-sub-meter": "Sensors & IoT",
  "555-astable-blinker": "Circuits",
  "4-bit-counter": "Digital logic",
  "iot-weather-station": "Sensors & IoT",
  "regulated-dc-supply": "Circuits",
  "wifi-security-camera": "Sensors & IoT",
  "cnc-plotter": "Robotics",
};

export function recipeTopic(slug: string): RecipeTopic {
  return topicBySlug[slug] ?? "Circuits";
}

export const departmentVisuals: Record<Department, { product: string; tone: ToneName; focus: string }> = {
  EEE: { product: "digital-oscilloscope", tone: "sky", focus: "Circuits, electronics, digital logic and communication" },
  CSE: { product: "raspberry-pi-4", tone: "blue", focus: "Computer architecture, networks and embedded systems" },
  CE: { product: "digital-theodolite", tone: "butter", focus: "Surveying, concrete and environmental testing" },
  ARCH: { product: "architect-scale-ruler", tone: "yellow", focus: "Drafting, physical models and building performance" },
  ME: { product: "vernier-caliper", tone: "sky", focus: "Metrology, thermodynamics and fluid machinery" },
  BME: { product: "pulse-oximeter", tone: "navy", focus: "Bioinstrumentation, biosignal filtering and pulse oximetry" },
  IPE: { product: "plc-trainer", tone: "sky", focus: "Production systems and automation" },
};

export function getDepartmentGuide(slug: string) {
  return labGuides.find(({ department }) => department.toLowerCase() === slug);
}

export function labGuidePath(department: Department) {
  return `/learn/lab-guides/${department.toLowerCase()}`;
}
