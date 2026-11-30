

const newsData = {
  nodes: [
    {
      id: 1,
      title: "AI Breakthrough in Healthcare",
      content:
        "Artificial intelligence is revolutionizing healthcare with advancements in diagnosis, treatment planning, and personalized medicine.",
      time: "2024-03-20",
    },
    {
      id: 2,
      title: "Climate Change Impact Study",
      content:
        "World leaders announce ambitious climate targets focusing on renewable energy and carbon emission reduction.",
      time: "2024-03-21",
    },
    {
      id: 3,
      title: "Space Exploration Update",
      content:
        "NASA's mission unveils groundbreaking discoveries about distant galaxies, expanding our cosmic understanding.",
      time: "2024-03-22",
    },
    {
      id: 4,
      title: "Quantum Computing Milestone",
      content:
        "Scientists achieve unprecedented quantum computational advantage, solving complex problems beyond classical computers.",
      time: "2024-03-23",
    },
    {
      id: 5,
      title: "Renewable Energy Innovation",
      content:
        "Breakthrough in solar cell technology achieves record efficiency, promising affordable sustainable energy.",
      time: "2024-03-24",
    },
    {
      id: 6,
      title: "AI Aids in Pandemic Response",
      content:
        "AI plays a crucial role in tracking and predicting infectious diseases, enhancing global pandemic responses.",
      time: "2024-03-25",
    },
    {
      id: 7,
      title: "Global Climate Summit Achieves Breakthrough",
      content:
        "Nations agree on a historic pact to reduce carbon emissions by 50% over the next decade, investing in green tech.",
      time: "2024-03-26",
    },
    {
      id: 8,
      title: "Commercial Spaceflight Launched",
      content:
        "Private companies successfully launch commercial spaceflights, marking the dawn of space tourism.",
      time: "2024-03-27",
    },
    {
      id: 9,
      title: "Quantum Internet Development Advances",
      content:
        "Researchers make significant strides toward a quantum internet, promising ultra-secure communication.",
      time: "2024-03-28",
    },
    {
      id: 10,
      title: "Breakthrough in Fusion Energy",
      content:
        "Scientists achieve net-positive energy from controlled fusion, indicating a future of limitless clean energy.",
      time: "2024-03-29",
    },
  ],

  links: [
    { source: 1, target: 6 },
    { source: 1, target: 4 },
    { source: 2, target: 5 },
    { source: 2, target: 7 },
    { source: 3, target: 8 },
    { source: 4, target: 9 },
    { source: 5, target: 10 },
    { source: 6, target: 7 },
    { source: 7, target: 10 },
    { source: 8, target: 9 },
    { source: 5, target: 8 },
    { source: 9, target: 10 },
  ],
};

// get data to return a copy of the newsData object

export default newsData;
