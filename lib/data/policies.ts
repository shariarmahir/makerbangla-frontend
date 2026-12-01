/**
 * Every MakerBangla policy in one place (client-supplied text, 30 November 2026), rendered by `/policies`.
 * `/privacy` and `/terms` redirect to their sections here. Edit the wording in this file only.
 *
 * Blocks: a string is a paragraph, `{ list }` a bulleted list, `{ steps }` a numbered list,
 * `{ group, list }` a small sub-heading followed by a list.
 */
import { site } from "@/lib/site";

export type PolicyBlock = string | { list: string[] } | { steps: string[] } | { group: string; list: string[] };
export type PolicySection = { heading: string; blocks: PolicyBlock[] };
export type Policy = { id: string; number: string; title: string; sections: PolicySection[] };

export const policiesEffective = "30 November 2026";
export const businessAddress = "Adabor, Mohammadpur, Dhaka, Bangladesh";

const contact = (heading = "Contact"): PolicySection => ({ heading, blocks: [`Email: ${site.email}`] });

export const policies: Policy[] = [
  {
    id: "privacy",
    number: "01",
    title: "Privacy Policy",
    sections: [
      {
        heading: "Introduction",
        blocks: [
          `Welcome to ${site.name}. We value your privacy and are committed to protecting your personal information.`,
          `${site.name} is an online platform dedicated to providing hobby electronics products, electronic components, development boards, DIY modules, and educational resources for students, researchers, engineers, educators, and electronics enthusiasts.`,
          "In addition to our online store, we publish electronics project tutorials, technical articles, open-source hardware designs, and educational content to support the maker and engineering community.",
          "This Privacy Policy explains how we collect, use, store, disclose, and protect your personal information when you visit our website, create an account, purchase products, subscribe to updates, or interact with our content.",
          "By using our website, you acknowledge that you have read this Privacy Policy.",
        ],
      },
      {
        heading: "Information we collect",
        blocks: [
          "We may collect different types of information depending on how you interact with our website.",
          { group: "Personal information — when you place an order, register an account, or contact us, we may collect:", list: ["Full name", "Email address", "Phone number", "Billing address", "Shipping address", "Order details and purchase history", "Account login information", "Information you voluntarily provide through contact forms or communications"] },
          { group: "Transaction information — when you purchase products, we collect what is necessary to process and manage your orders:", list: ["Products purchased", "Order number", "Payment method", "Transaction status", "Billing and delivery information"] },
          "Payment card details and other sensitive payment credentials are handled by the relevant payment service provider where applicable. We do not intentionally store complete payment card details on our website.",
          { group: "Automatically collected information — when you visit our website, certain technical information may be collected automatically:", list: ["IP address", "Browser type and version", "Operating system", "Device information", "Pages visited", "Date and time of visits", "Referring website addresses", "Website usage and interaction information"] },
          "This information helps us understand website performance, improve user experience, and maintain website security.",
        ],
      },
      {
        heading: "Cookies and similar technologies",
        blocks: [
          "Our website may use cookies and similar technologies to improve functionality and user experience. Cookies may be used to:",
          { list: ["Maintain shopping cart functionality.", "Remember login sessions.", "Store user preferences.", "Improve website performance.", "Understand visitor behavior.", "Support website analytics and marketing activities, where enabled."] },
          "You can manage or disable cookies through your browser settings. However, disabling certain cookies may affect shopping cart functionality, login sessions, or other website features.",
        ],
      },
      {
        heading: "How we use your information",
        blocks: [
          "We use collected information for legitimate business and operational purposes, including:",
          { list: ["Processing and fulfilling customer orders.", "Managing payments and delivery arrangements.", "Creating and maintaining customer accounts.", "Communicating order confirmations and delivery updates.", "Responding to customer questions and support requests.", "Providing information about products and services.", "Improving our website, products, tutorials, and educational resources.", "Maintaining website security and preventing fraudulent activities.", "Analyzing website traffic and user engagement.", "Complying with applicable legal and regulatory requirements."] },
          "We will not use your personal information for purposes incompatible with the purposes described in this policy without an appropriate legal basis.",
        ],
      },
      {
        heading: "Sharing of information",
        blocks: [
          "We do not sell or rent your personal information to third parties. However, we may share necessary information with trusted third-party service providers to operate our website and fulfill customer orders. These providers may include:",
          { list: ["Payment service providers: to process payments and verify transactions.", "Delivery and courier companies: to deliver purchased products.", "Website hosting providers: to host and maintain our website.", "Website analytics providers: to understand website performance and visitor behavior, where enabled.", "Technical service providers: to maintain website security, functionality, and performance."] },
          "These service providers may access only the information necessary to perform their respective services and are expected to handle such information appropriately.",
          "We may also disclose information when required by applicable laws, regulations, legal proceedings, or lawful requests from relevant authorities.",
        ],
      },
      {
        heading: "Product purchases and order information",
        blocks: [
          `When you purchase products from ${site.name}, we use the information you provide to process your order, arrange delivery, and provide customer support.`,
          "Your contact and delivery information may be shared with courier companies or other relevant service providers to complete the delivery process.",
          "We may retain order records for accounting, business administration, customer support, and legal compliance purposes.",
        ],
      },
      {
        heading: "Educational content and open-source resources",
        blocks: [
          `${site.name} publishes educational materials, electronics tutorials, project documentation, and open-source hardware resources.`,
          "Accessing or downloading publicly available tutorials, project files, firmware, PCB designs, or other open-source resources does not normally require you to provide personal information unless a particular feature or service requires it.",
          "If you submit comments, feedback, project contributions, or other information through our website, the information you voluntarily provide may be processed to facilitate communication and community engagement.",
          "Any personal information submitted publicly, such as through website comments, may be visible to other visitors. Please avoid sharing sensitive personal information in public areas.",
          "Open-source project files and documentation may be distributed under their respective licenses. Those licenses govern the use and redistribution of the relevant materials and are separate from this Privacy Policy.",
        ],
      },
      {
        heading: "Data retention",
        blocks: [
          "We retain personal information only for as long as reasonably necessary to fulfill the purposes described in this policy, including order processing, customer support, business operations, security, and legal compliance.",
          "Order and transaction records may be retained for the period required by applicable laws and accounting obligations.",
          "When personal information is no longer required, we will take reasonable steps to delete, anonymize, or securely dispose of it, subject to applicable legal retention requirements.",
        ],
      },
      {
        heading: "Data security",
        blocks: [
          "We take reasonable technical and organizational measures to protect personal information against unauthorized access, disclosure, alteration, loss, or misuse. These measures may include website security tools, access restrictions, secure connections, and appropriate administrative safeguards.",
          "However, no method of internet transmission or electronic storage is completely secure. Therefore, we cannot guarantee absolute security of information transmitted to or stored on our website.",
        ],
      },
      {
        heading: "Your privacy rights",
        blocks: [
          "Subject to applicable laws, you may have the right to:",
          { list: ["Request access to personal information we hold about you.", "Request correction of inaccurate or incomplete information.", "Request deletion of personal information where legally permissible.", "Withdraw consent where processing is based on consent.", "Object to certain uses of your personal information.", "Unsubscribe from promotional communications."] },
          "To exercise these rights, please contact us using the contact information below. We may need to verify your identity before processing certain requests.",
        ],
      },
      {
        heading: "Third-party websites and services",
        blocks: [
          "Our website may contain links to external websites, including electronics manufacturers, component suppliers, open-source repositories, documentation platforms, educational resources, and other third-party services. These external websites operate independently and have their own privacy policies and practices.",
          `${site.name} is not responsible for the privacy practices, content, or security of third-party websites. We encourage visitors to review the relevant privacy policies before providing personal information to external services.`,
        ],
      },
      {
        heading: "Children's privacy",
        blocks: [
          "Our website provides educational resources and electronics products that may be useful to students and young learners. However, we do not knowingly collect personal information from children without appropriate authorization or a valid legal basis.",
          "If you believe that a child has provided personal information to us inappropriately, please contact us so that we can review the situation and take appropriate action.",
        ],
      },
      {
        heading: "Changes to this Privacy Policy",
        blocks: [
          "We may update this Privacy Policy from time to time to reflect changes in our business operations, website functionality, technologies, or applicable legal requirements. Any updated version will be published on this page with a revised effective date.",
          "We encourage visitors and customers to review this page periodically to stay informed about how we protect personal information.",
        ],
      },
      {
        heading: "Contact us",
        blocks: [
          "If you have questions, concerns, or requests regarding this Privacy Policy or the handling of your personal information, please contact us:",
          { list: [`Website: ${site.url}`, `Business name: ${site.name}`, `Email: ${site.email}`, `Business address: ${businessAddress}`] },
          "We will make reasonable efforts to respond to privacy-related inquiries within an appropriate timeframe.",
        ],
      },
    ],
  },
  {
    id: "terms",
    number: "02",
    title: "Terms & Conditions",
    sections: [
      {
        heading: "Acceptance of terms",
        blocks: [
          `Welcome to ${site.name}. By accessing or using this website, creating an account, purchasing products, or downloading resources, you agree to comply with these Terms & Conditions.`,
          "If you do not agree with these terms, please discontinue using the relevant website services.",
        ],
      },
      {
        heading: "About our services",
        blocks: [
          `${site.name} provides:`,
          { list: ["Electronic components and modules.", "Development boards and embedded systems products.", "Sensors and electronic accessories.", "Original and custom-designed hardware products.", "Educational electronics tutorials.", "Technical articles and project documentation.", "Open-source hardware and software resources."] },
        ],
      },
      {
        heading: "Product information",
        blocks: [
          "We make reasonable efforts to ensure that product descriptions, photographs, specifications, prices, and availability are accurate. However:",
          { list: ["Actual product appearance may differ slightly from photographs.", "Specifications may change due to manufacturer revisions.", "Product availability may change without prior notice.", "Some electronic modules may have different revisions or component variations."] },
          "Customers should review product descriptions and specifications before purchasing.",
        ],
      },
      {
        heading: "Pricing and orders",
        blocks: [
          "All prices are displayed in Bangladeshi Taka (BDT), unless otherwise stated. We reserve the right to update product prices, descriptions, and availability.",
          `An order is subject to confirmation and acceptance by ${site.name}. We reserve the right to cancel an order in cases such as:`,
          { list: ["Incorrect product pricing.", "Stock unavailability.", "Suspected fraudulent transactions.", "Incorrect or incomplete customer information.", "Other legitimate operational or legal reasons."] },
          "If payment has already been received for a cancelled order, the applicable refund process will be followed.",
        ],
      },
      {
        heading: "Customer responsibilities",
        blocks: [
          "Customers agree to:",
          { list: ["Provide accurate contact and delivery information.", "Use the website lawfully.", "Avoid fraudulent purchases.", "Avoid unauthorized access to the website.", "Respect intellectual property rights.", "Avoid submitting malicious content or harmful files."] },
        ],
      },
      {
        heading: "Intellectual property",
        blocks: [
          "Website content, including original articles, photographs, graphics, product descriptions, logos, and designs, is protected by applicable intellectual property laws unless otherwise stated.",
          "Open-source projects are governed by their respective licenses.",
          `Nothing in these Terms transfers ownership of ${site.name}'s intellectual property to customers.`,
        ],
      },
      {
        heading: "Limitation of liability",
        blocks: [
          `To the extent permitted by applicable law, ${site.name} shall not be responsible for indirect or consequential losses resulting from the use or inability to use the website, products, or educational resources.`,
          "Nothing in these terms excludes liability that cannot legally be excluded.",
        ],
      },
      { heading: "Changes to terms", blocks: ["We may update these terms periodically. Updated terms will be published on this page."] },
      { heading: "Governing law", blocks: ["These Terms & Conditions are subject to the applicable laws of Bangladesh."] },
      { heading: "Contact", blocks: [`Email: ${site.email}`, `Website: ${site.url}`] },
    ],
  },
  {
    id: "shipping",
    number: "03",
    title: "Shipping & Delivery Policy",
    sections: [
      {
        heading: "Delivery coverage",
        blocks: [
          `${site.name} currently serves customers in Bangladesh.`,
          "International delivery, if introduced, will be subject to separate shipping arrangements and applicable customs requirements.",
        ],
      },
      {
        heading: "Order processing",
        blocks: [
          "Orders are generally processed after successful order confirmation and payment verification, where applicable. Processing time may vary depending on:",
          { list: ["Product availability.", "Order quantity.", "Custom product requirements.", "Holidays and operational schedules."] },
        ],
      },
      {
        heading: "Delivery time",
        blocks: [
          "Estimated delivery times depend on the customer's location and courier service. Typical delivery arrangements:",
          { list: ["Inside Dhaka: the estimated delivery time is shared when we confirm your order.", "Outside Dhaka: the estimated delivery time is shared when we confirm your order.", "Special or custom products: as communicated during order confirmation."] },
          "These are estimates and not guaranteed delivery deadlines.",
        ],
      },
      {
        heading: "Delivery charges",
        blocks: [
          "Delivery charges will be displayed during checkout or communicated before order confirmation. Charges may vary depending on:",
          { list: ["Delivery location.", "Package size and weight.", "Courier service.", "Special handling requirements."] },
        ],
      },
      {
        heading: "Courier services",
        blocks: [
          "We may use third-party courier services to deliver customer orders.",
          "Once a package is handed over to the courier, delivery schedules and transportation are subject to the courier's operational conditions.",
        ],
      },
      {
        heading: "Delivery address",
        blocks: [
          "Customers are responsible for providing accurate shipping addresses and contact numbers.",
          "Additional delivery charges may apply if an incorrect address or failed delivery requires another shipment.",
        ],
      },
      {
        heading: "Receiving orders",
        blocks: [
          "Customers should inspect packages upon delivery.",
          `If a package appears visibly damaged, customers should document the condition and contact ${site.name} as soon as possible.`,
        ],
      },
      {
        heading: "Delayed or lost shipments",
        blocks: [
          "If a shipment is delayed or appears lost, please contact us with your order number.",
          "We will coordinate with the relevant courier service to investigate the issue.",
        ],
      },
      contact(),
    ],
  },
  {
    id: "returns",
    number: "04",
    title: "Return, Refund & Cancellation Policy",
    sections: [
      {
        heading: "Return eligibility",
        blocks: [
          `${site.name} aims to provide customers with a transparent and fair return process.`,
          "Customers may request a return within 7 days of receiving an eligible product, provided that:",
          { list: ["The product is unused.", "The original packaging remains unopened.", "All accessories and supplied items are included.", "The product is in its original condition.", "Proof of purchase is available."] },
          "All returns remain subject to applicable consumer protection laws.",
        ],
      },
      {
        heading: "Non-returnable products",
        blocks: [
          `Unless required by applicable law or otherwise approved by ${site.name}, the following may not qualify for a change-of-mind return:`,
          { list: ["Opened electronic components.", "Used development boards and modules.", "Products damaged through customer misuse.", "Products with missing accessories or packaging.", "Custom-built or specially configured products.", "Products damaged due to incorrect electrical connections or improper handling."] },
          "This section does not remove any applicable statutory rights relating to defective, incorrect, or misrepresented products.",
        ],
      },
      {
        heading: "Damaged or incorrect products",
        blocks: [
          "If you receive:",
          { list: ["A physically damaged product.", "An incorrect product.", "An incomplete order.", "A product that was defective upon arrival."] },
          "Please contact us as soon as possible, preferably within 48 hours of delivery, with photographs or videos and your order number.",
          "We will review the case and determine an appropriate resolution under applicable law and our order terms.",
        ],
      },
      {
        heading: "Return procedure",
        blocks: [
          "To request a return:",
          { steps: ["Contact us with your order number.", "Explain the reason for the return.", "Provide photographs or other supporting information if requested.", "Wait for return authorization and instructions.", "Send the product using the agreed return procedure."] },
          "Please do not send products back without contacting us first.",
        ],
      },
      {
        heading: "Return shipping costs",
        blocks: [
          "For approved change-of-mind returns, the customer is generally responsible for return shipping costs.",
          `Where a return is due to an error attributable to ${site.name}, or where applicable law requires otherwise, the relevant shipping costs will be handled accordingly.`,
        ],
      },
      {
        heading: "Refund processing",
        blocks: [
          "Approved refunds will generally be issued through the original payment method where possible, or another mutually agreed method.",
          "Refund processing time depends on the payment provider and banking system.",
          "Any applicable deductions or delivery charges will be communicated before processing, subject to applicable law.",
        ],
      },
      {
        heading: "Order cancellation",
        blocks: [
          "Customers may request cancellation before an order is dispatched.",
          "Once an order has been shipped, cancellation may no longer be possible. The customer may instead follow the applicable return procedure.",
          "Custom or specially prepared products may have additional cancellation restrictions, provided these are disclosed before purchase and are lawful.",
        ],
      },
      contact(),
    ],
  },
  {
    id: "warranty",
    number: "05",
    title: "Product Warranty & DOA Policy",
    sections: [
      {
        heading: "General warranty approach",
        blocks: [
          `${site.name} sells a variety of electronic components, development boards, sensors, modules, accessories, and original hardware products.`,
          "Unless a warranty is explicitly mentioned on the individual product page or invoice, products are sold without an additional voluntary seller-provided warranty.",
          "Any manufacturer's warranty or other product-specific warranty will be identified where applicable.",
          "Nothing in this policy excludes mandatory rights or remedies available under applicable law.",
        ],
      },
      {
        heading: "Manufacturer warranty",
        blocks: [
          "Some products may carry manufacturer warranties.",
          "Where applicable, the warranty period, coverage, and claim procedure will be specified in the product listing or accompanying documentation.",
          "Manufacturer warranty terms may vary by product and manufacturer.",
        ],
      },
      {
        heading: "Dead on arrival (DOA)",
        blocks: [
          "A product may qualify for DOA assessment if it is found to be non-functional upon initial inspection under appropriate operating conditions.",
          "Customers should contact us promptly after delivery and provide:",
          { list: ["Order number.", "Product details.", "Description of the issue.", "Photographs or videos where possible.", "Relevant power supply and connection details."] },
          "We may request the product for inspection before determining the appropriate resolution.",
        ],
      },
      {
        heading: "Conditions not covered by voluntary warranty",
        blocks: [
          `Where no warranty applies, ${site.name} does not provide a voluntary warranty against ordinary component failure or wear.`,
          "Damage caused by the following may not qualify for a voluntary warranty claim:",
          { list: ["Incorrect voltage or polarity.", "Reverse power connections.", "Overcurrent or short circuits.", "Improper soldering.", "Physical damage.", "Electrostatic discharge.", "Incorrect wiring.", "Unauthorized modification.", "Improper storage or handling."] },
          "These exclusions do not override applicable statutory rights.",
        ],
      },
      {
        heading: `Original ${site.name} products`,
        blocks: [`For products designed or assembled by ${site.name}, any applicable warranty or support commitment will be specified individually on the relevant product page.`],
      },
      contact(),
    ],
  },
  {
    id: "payment",
    number: "06",
    title: "Payment Policy",
    sections: [
      {
        heading: "Accepted payment methods",
        blocks: [
          `${site.name} may accept the following payment methods, depending on availability:`,
          { list: ["bKash.", "Nagad.", "Rocket.", "Bank transfer.", "Cash on Delivery.", "Online payment gateway."] },
          `Only the payment methods displayed during checkout or explicitly confirmed by ${site.name} are available for a particular order.`,
        ],
      },
      {
        heading: "Payment confirmation",
        blocks: [
          "Orders requiring advance payment will be processed after successful payment verification.",
          "Customers using manual payment methods may be asked to provide a transaction reference or other necessary payment confirmation.",
        ],
      },
      {
        heading: "Payment security",
        blocks: [
          "We use appropriate payment processing arrangements to handle transactions.",
          `Customers should never share their payment PINs, passwords, or one-time verification codes with anyone claiming to represent ${site.name}.`,
        ],
      },
      {
        heading: "Incorrect payments",
        blocks: [
          "If you accidentally make an incorrect payment or experience a failed transaction, contact us with the relevant transaction information.",
          "Do not share sensitive payment credentials.",
        ],
      },
      {
        heading: "Cash on delivery",
        blocks: [
          "Cash on Delivery may be available for eligible locations and orders.",
          "Customers are expected to accept confirmed orders and provide accurate delivery information.",
          "Repeated refusal of confirmed orders may result in restrictions on future Cash on Delivery orders.",
        ],
      },
      { heading: "Refunds", blocks: ["Refunds for cancelled or approved returned orders will follow the Return, Refund & Cancellation Policy."] },
      { heading: "Currency", blocks: ["Unless otherwise stated, all website prices are displayed in Bangladeshi Taka (BDT)."] },
    ],
  },
  {
    id: "safety",
    number: "07",
    title: "Product Usage & Safety Disclaimer",
    sections: [
      {
        heading: "Intended use",
        blocks: [
          `${site.name} supplies electronic components, modules, development boards, sensors, and DIY electronics products primarily intended for educational, research, prototyping, and development purposes.`,
          "Some products may require technical knowledge and appropriate handling.",
        ],
      },
      {
        heading: "Electrical safety",
        blocks: [
          "Electronic components and modules may operate at different voltage and current levels. Customers must:",
          { list: ["Verify operating voltage before connecting a device.", "Check polarity and pin configurations.", "Use suitable power supplies.", "Avoid exceeding rated current and voltage.", "Prevent short circuits.", "Follow manufacturer datasheets and application notes."] },
        ],
      },
      {
        heading: "Lithium batteries",
        blocks: [
          "Lithium-ion and lithium-polymer batteries require careful handling.",
          "Improper charging, discharging, wiring, storage, or physical damage can result in fire, injury, or property damage.",
          "Use appropriate protection circuits and chargers. Never puncture, crush, short-circuit, or expose batteries to excessive heat.",
        ],
      },
      {
        heading: "Mains electricity",
        blocks: [
          "Projects involving AC mains electricity can cause serious injury or death.",
          "Only appropriately qualified and experienced individuals should work with mains-powered circuits.",
          "Use proper isolation, enclosures, fuses, grounding, and other required safety measures.",
        ],
      },
      {
        heading: "Project tutorials",
        blocks: [
          "Tutorials and project guides are provided for educational and informational purposes.",
          "Circuit diagrams, firmware, software, and construction methods may require adaptation to individual applications.",
          "Readers are responsible for verifying component ratings, operating conditions, and safety requirements.",
        ],
      },
      {
        heading: "Professional applications",
        blocks: ["Unless explicitly stated and appropriately certified, products and DIY projects should not be assumed suitable for medical, industrial safety, life-support, aviation, or other safety-critical applications."],
      },
      {
        heading: "User responsibility",
        blocks: ["Users are responsible for selecting, installing, testing, and operating products safely and in accordance with manufacturer documentation and applicable regulations."],
      },
    ],
  },
  {
    id: "open-source",
    number: "08",
    title: "Open-Source Licensing Policy",
    sections: [
      {
        heading: "Our open-source commitment",
        blocks: [
          `${site.name} supports knowledge sharing, experimentation, open hardware, and collaborative engineering.`,
          "We publish project tutorials, circuit designs, PCB layouts, firmware, source code, and other technical resources to support the maker and research community.",
        ],
      },
      {
        heading: "Project-specific licensing",
        blocks: [
          `Not all content published on ${site.name} is automatically open-source. Each open-source project may have its own license.`,
          "The applicable license will be identified on the relevant project page, repository, or downloadable package. Examples include:",
          { group: "Hardware designs", list: ["CERN Open Hardware Licence (CERN-OHL).", "Other suitable open-hardware licenses."] },
          { group: "Software and firmware", list: ["MIT License.", "Apache License 2.0.", "GNU General Public License (GPL)."] },
          { group: "Documentation and educational materials", list: ["Creative Commons Attribution (CC BY).", "Other suitable Creative Commons licenses."] },
        ],
      },
      {
        heading: "Permitted uses",
        blocks: [
          "The rights to use, modify, reproduce, distribute, or commercially exploit a project depend on its specific license.",
          "Users must follow the conditions of the applicable license. For example, some licenses require attribution, disclosure of source files, or distribution under the same license.",
        ],
      },
      {
        heading: "Third-party resources",
        blocks: [
          "Some projects may incorporate libraries, components, reference designs, images, or other resources developed by third parties.",
          "Such materials remain subject to their original licenses and terms.",
        ],
      },
      {
        heading: "Commercial use",
        blocks: [
          "Commercial use of an open-source project is permitted only to the extent allowed by its applicable license.",
          "Customers should review the relevant license before manufacturing or commercially distributing a design.",
        ],
      },
      {
        heading: "No automatic license",
        blocks: ["Unless a project explicitly states otherwise, downloading a file or viewing a tutorial does not grant permission to commercially reproduce or redistribute copyrighted material."],
      },
      { heading: "Questions", blocks: [`For licensing questions, contact: ${site.email}`] },
    ],
  },
  {
    id: "copyright",
    number: "09",
    title: "Copyright & Intellectual Property Policy",
    sections: [
      {
        heading: "Ownership of website content",
        blocks: [
          `Unless otherwise stated, ${site.name} owns or has permission to use the content published on its website. This may include:`,
          { list: ["Original articles and tutorials.", "Product photographs and graphics.", "Original PCB designs.", "Original circuit diagrams.", "Original product descriptions.", "Logos and branding.", "Videos and technical illustrations.", "Custom-developed software and firmware."] },
        ],
      },
      {
        heading: "Restrictions on use",
        blocks: [
          "Without appropriate permission or a valid license, users may not:",
          { list: ["Reproduce entire articles.", "Copy and republish original tutorials.", "Redistribute copyrighted photographs.", "Sell or redistribute proprietary designs.", "Remove copyright or attribution notices.", `Misrepresent ${site.name}'s work as their own.`] },
        ],
      },
      {
        heading: "Open-source exceptions",
        blocks: [
          "Some materials are intentionally released under open-source or Creative Commons licenses.",
          "The applicable project license takes precedence for the materials it covers.",
        ],
      },
      {
        heading: "Attribution",
        blocks: ["When using content under a license requiring attribution, users must provide appropriate credit and comply with the license requirements."],
      },
      {
        heading: "Copyright complaints",
        blocks: [
          `If you believe that content published on ${site.name} infringes your intellectual property rights, please contact us. Include:`,
          { list: ["Your name and contact information.", "Identification of the copyrighted work.", "The URL of the allegedly infringing material.", "An explanation of your ownership or authorization.", "Any supporting documentation."] },
          "We will review legitimate complaints and take appropriate action.",
        ],
      },
      contact(),
    ],
  },
  {
    id: "support",
    number: "10",
    title: "Technical Support Policy",
    sections: [
      {
        heading: "Our technical support commitment",
        blocks: [
          `${site.name} aims to support customers in using the electronic products purchased from our store.`,
          "We understand that electronics products may require technical knowledge, configuration, and troubleshooting.",
        ],
      },
      {
        heading: "Available support",
        blocks: [
          "Depending on the product and available resources, support may include:",
          { list: ["Basic product usage guidance.", "Datasheets and documentation.", "Pin configuration information.", "Installation guidance.", "Basic troubleshooting.", "Links to manufacturer resources.", "Guidance on relevant tutorials."] },
        ],
      },
      {
        heading: "Support limitations",
        blocks: [
          "Technical support does not automatically include:",
          { list: ["Complete project development.", "Custom firmware development.", "PCB redesign.", "Circuit modification.", "Hardware repair.", "Full debugging of customer-developed projects.", "On-site technical assistance.", "Guaranteed compatibility with every third-party device or software platform."] },
          "These services may be offered separately if available.",
        ],
      },
      {
        heading: "Support requests",
        blocks: [
          "Customers should provide:",
          { list: ["Order number, where applicable.", "Product name and model.", "Hardware revision, if available.", "Description of the problem.", "Relevant photographs or videos.", "Error messages or logs.", "Power supply and connection details."] },
          "Providing complete information helps us investigate issues more efficiently.",
        ],
      },
      {
        heading: "Response time",
        blocks: [
          "We aim to respond to technical inquiries as quickly as we can during business hours.",
          "Actual response times may vary depending on inquiry volume, product complexity, and availability of technical personnel.",
        ],
      },
      {
        heading: "Third-party products",
        blocks: [
          "For products manufactured by other companies, we may refer customers to the manufacturer's official documentation or support resources.",
          "We cannot guarantee the availability or response time of third-party support services.",
        ],
      },
      {
        heading: "Paid technical services",
        blocks: ["Advanced engineering assistance, custom development, project consultation, and other specialized services may be subject to separate agreements and charges."],
      },
      contact(),
    ],
  },
];

/** "General policy information" closing block from the client's document. */
export const generalPolicyInfo = [
  `All policies published on ${site.name} are intended to explain our business practices and website operating conditions.`,
  "We may update these policies when necessary.",
  "If any provision conflicts with mandatory applicable law, the applicable legal requirements will prevail.",
];
