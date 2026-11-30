import type { Department } from "./catalog";

export type LabGuide = { course: string; kit: string[]; experiments: string };

export const labGuides: { department: Department; title: string; labs: LabGuide[] }[] = [
  {
    department: "EEE", title: "Electrical & Electronic Engineering",
    labs: [
      { course: "Electrical Circuits I & II", kit: ["breadboard-830", "digital-multimeter", "bench-power-supply", "function-generator", "digital-oscilloscope", "resistor-kit", "capacitor-kit-electrolytic", "step-down-transformer"], experiments: "KVL/KCL verification, Thevenin/Norton equivalents, RLC resonance, AC power-factor correction." },
      { course: "Electronics I & II", kit: ["diode-1n4007-pack", "bjt-transistor-kit", "irf540n-mosfet", "lm741-op-amp", "lm358-dual-op-amp", "ne555-timer-ic"], experiments: "Bridge rectifiers with filters, CE/CS amplifiers, active filters, multivibrators, Wien-bridge oscillators." },
      { course: "Digital Logic Design", kit: ["digital-logic-trainer", "ttl-74xx-ic-kit", "seven-segment-display", "led-5mm-assorted"], experiments: "Boolean minimization, multiplexers, full adders, JK/D flip-flops, counters, 4-bit ALU." },
      { course: "Microprocessor & Interfacing", kit: ["microprocessor-8086", "arduino-uno-r3", "arduino-mega-2560", "stm32-blue-pill", "esp32-devkit-v1", "hc-sr04-ultrasonic-sensor", "lcd-16x2-i2c", "sg90-micro-servo", "stepper-28byj48-uln2003", "l298n-motor-driver"], experiments: "Assembly arithmetic and interrupts, ADC/DAC, PWM motor control, UART/I²C/SPI sensors." },
      { course: "Communication & VLSI", kit: ["fiber-patch-cord", "function-generator", "digital-oscilloscope"], experiments: "AM/FM/ASK/FSK/PSK modulation, PCM encoding, optical link budgets." },
    ],
  },
  {
    department: "CSE", title: "Computer Science & Engineering",
    labs: [
      { course: "Digital Logic & Computer Architecture", kit: ["ttl-74xx-ic-kit", "breadboard-830", "usb-logic-analyzer"], experiments: "Combinational and sequential circuits, datapath experiments." },
      { course: "Operating Systems & Networks", kit: ["rj45-crimping-tool", "fiber-patch-cord"], experiments: "Cable termination, socket programming, VLAN/OSPF routing, packet capture." },
      { course: "AI, ML & Microcontrollers", kit: ["raspberry-pi-4", "esp32-cam", "arduino-uno-r3", "esp32-devkit-v1"], experiments: "Edge image classification, IoT telemetry, sensor data pipelines." },
    ],
  },
  {
    department: "CE", title: "Civil Engineering",
    labs: [
      { course: "Practical Surveying", kit: ["digital-theodolite", "auto-level-tripod", "prismatic-compass", "measuring-tape", "handheld-gps"], experiments: "Closed traverse, contour mapping, fly levelling, curve setting-out." },
      { course: "Materials & Concrete", kit: ["slump-cone-set", "vernier-caliper"], experiments: "Concrete workability, mix design, rebar dimension checks." },
      { course: "Environmental Engineering", kit: ["ph-meter", "turbidity-meter"], experiments: "Drinking-water quality, alum coagulation (jar test), wastewater analysis." },
    ],
  },
  {
    department: "ARCH", title: "Architecture",
    labs: [
      { course: "Basic Design & Graphic Communication", kit: ["drafting-board-a1", "t-square", "set-square-pair", "technical-pen-set", "architect-scale-ruler", "balsa-wood-sheets", "foam-board"], experiments: "Orthographic and axonometric drafting, physical massing models." },
      { course: "Building Physics & Climatology", kit: ["lux-meter", "anemometer", "sound-level-meter"], experiments: "Daylight factor, cross-ventilation, reverberation and thermal comfort studies." },
      { course: "Design Studios", kit: ["fdm-3d-printer", "foam-board", "balsa-wood-sheets"], experiments: "Studio models from residence to urban masterplan." },
    ],
  },
  {
    department: "ME", title: "Mechanical Engineering",
    labs: [
      { course: "Machine Shop & Metrology", kit: ["vernier-caliper", "micrometer"], experiments: "Turning, milling and welding with precise inspection." },
      { course: "Thermodynamics & Heat Transfer", kit: ["thermocouple-k-type", "digital-multimeter"], experiments: "IC engine tests, heat exchanger effectiveness, conduction and convection." },
      { course: "Fluid Machinery & Mechatronics", kit: ["plc-trainer", "pneumatic-cylinder", "anemometer"], experiments: "Pump characteristics, airfoil lift/drag, PLC ladder logic, PID tuning." },
    ],
  },
  {
    department: "BME", title: "Biomedical Engineering",
    labs: [
      { course: "Bioinstrumentation", kit: ["pulse-oximeter", "lm358-dual-op-amp", "lm741-op-amp", "digital-oscilloscope"], experiments: "ECG/EMG amplifiers, pulse oximetry, biosignal filtering." },
    ],
  },
];
