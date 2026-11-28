export const projectTemplates = {
  "logic-ic": {
    course: "DIP logic gate test",
    experiments: "Test a 74HC08 AND gate with all four input combinations. Record the output at pin 3 while changing inputs at pins 1 and 2. Repeat with a 74HC00 NAND gate.",
    parts: "74HC08 or 74HC00 DIP-14\n4.5 V battery pack\nBreadboard and jumpers\nMultimeter or logic probe",
  },
  arduino: {
    course: "Arduino sensor monitor",
    experiments: "Read a distance sensor and compare the readings as you move a target. Sketch the power, ground, and signal connections before the physical build.",
    parts: "Arduino Uno\nHC-SR04 distance sensor\nBreadboard and jumper wires",
  },
  "raspberry-pi": {
    course: "Raspberry Pi room monitor",
    experiments: "Plan a small monitor that records a sensor reading over time. Check the sensor’s interface and voltage requirements before connecting it to the Pi.",
    parts: "Raspberry Pi 4\nCompatible power supply\nMicroSD card\n3.3 V-compatible sensor",
  },
  stm32: {
    course: "STM32 input and output",
    experiments: "Plan a GPIO input that controls an indicator. Use the board documentation to identify a compatible input and the ground return.",
    parts: "STM32F103 Blue Pill\nCompatible programmer\nBreadboard, button, LED and current-limiting resistor",
  },
  jetson: {
    course: "NVIDIA Jetson vision lab",
    experiments: "Plan a camera-based experiment on a Jetson developer kit. Record your test conditions and compare how camera placement affects the result.",
    parts: "NVIDIA Jetson developer kit\nSupported camera\nModel-specific power supply and storage",
    reference: "https://developer.nvidia.com/embedded/learn/getting-started-jetson",
  },
} as const;
