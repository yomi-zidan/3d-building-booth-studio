
export const booths = [
  {
    id: "booth-01",
    number: "01",
    name: "Standard Booth",
    category: "Standard",
    description:
      "A compact and modern exhibition booth suitable for small exhibition spaces.",
    size: "3 × 3 m",
    image: "/booths/booth-01.jpg",
    model: "/models/0booth022test.fbx",
  },
  {
    id: "booth-02",
    number: "02",
    name: "Premium Booth",
    category: "Premium",
    description:
      "A spacious exhibition booth with additional display and branding areas.",
    size: "6 × 3 m",
    image: "/booths/booth-02.jpg",
    model: "/models/0booth022test.fbx",
  },
  {
    id: "booth-03",
    number: "03",
    name: "Luxury Booth",
    category: "Luxury",
    description:
      "A large exhibition booth designed for premium brand presentations and interactive experiences.",
    size: "6 × 6 m",
    image: "/booths/booth-03.jpg",
    model: "/models/0booth022test.fbx",
  },
];

export function getBoothById(id) {
  return booths.find((booth) => booth.id === id);
}
