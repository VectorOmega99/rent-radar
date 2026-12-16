// Areas per city with approximate centre points (for the map) and aliases people use in posts.
// Coordinates are approximate area centres, good for a map pin, not for an address.
// "mult" is only used to generate the sample data in sample.js.
(function (root) {
  const C = {
    Bengaluru: { center: [12.955, 77.63], zoom: 11, subreddits: ["bangalore", "bengaluru"], base: [18000, 30000, 45000], areas: [
      ["Koramangala", 12.9352, 77.6245, 1.35, ["kora", "koramangla"]], ["Indiranagar", 12.9719, 77.6412, 1.4, ["indira nagar", "100 ft road"]],
      ["HSR Layout", 12.9116, 77.6474, 1.25, ["hsr"]], ["Whitefield", 12.9698, 77.75, 1.0, ["itpl", "whitefeild"]],
      ["Marathahalli", 12.9569, 77.7011, 0.95, ["marathalli"]], ["Bellandur", 12.9304, 77.6784, 1.15, ["ecospace", "bellanduru"]],
      ["Electronic City", 12.8452, 77.6602, 0.75, ["e city", "ecity", "electronics city"]], ["BTM Layout", 12.9166, 77.6101, 0.95, ["btm"]],
      ["Jayanagar", 12.925, 77.5938, 1.15, []], ["JP Nagar", 12.9063, 77.5857, 1.0, ["j p nagar"]], ["Hebbal", 13.0358, 77.597, 1.1, []],
      ["Sarjapur Road", 12.91, 77.687, 1.05, ["sarjapur"]], ["Malleshwaram", 13.0031, 77.5643, 1.1, ["malleswaram"]], ["Yelahanka", 13.1007, 77.5963, 0.8, []]] },
    Pune: { center: [18.54, 73.85], zoom: 11, subreddits: ["pune"], base: [14000, 24000, 36000], areas: [
      ["Kothrud", 18.5074, 73.8077, 1.05, []], ["Baner", 18.559, 73.7868, 1.2, []], ["Hinjewadi", 18.5913, 73.7389, 0.95, ["hinjawadi", "phase 1", "phase 2"]],
      ["Wakad", 18.5975, 73.77, 1.0, []], ["Viman Nagar", 18.5679, 73.9143, 1.25, ["vimannagar"]], ["Kharadi", 18.5515, 73.9348, 1.15, ["eon"]],
      ["Hadapsar", 18.5089, 73.926, 0.9, []], ["Aundh", 18.558, 73.8075, 1.2, []], ["Koregaon Park", 18.5362, 73.894, 1.45, ["kp", "koregaon"]], ["Magarpatta", 18.5146, 73.929, 1.15, []]] },
    Gurugram: { center: [28.46, 77.07], zoom: 12, subreddits: ["gurgaon"], base: [20000, 32000, 50000], areas: [
      ["Cyber City", 28.495, 77.089, 1.4, ["dlf cyber city"]], ["Golf Course Road", 28.45, 77.1, 1.5, ["gcr"]], ["Sohna Road", 28.41, 77.042, 0.95, []],
      ["Sector 56", 28.423, 77.101, 1.05, ["sec 56"]], ["Sector 49", 28.412, 77.057, 1.0, ["sec 49"]], ["MG Road", 28.48, 77.08, 1.2, []],
      ["Palam Vihar", 28.505, 77.04, 0.85, []], ["South City 1", 28.46, 77.06, 1.1, ["south city"]], ["DLF Phase 4", 28.4665, 77.084, 1.2, ["dlf 4", "dlf phase iv"]]] },
    Hyderabad: { center: [17.44, 78.42], zoom: 11, subreddits: ["hyderabad"], base: [15000, 26000, 40000], areas: [
      ["Gachibowli", 17.4401, 78.3489, 1.2, []], ["Madhapur", 17.4483, 78.3915, 1.25, []], ["Kondapur", 17.46, 78.357, 1.1, []],
      ["HITEC City", 17.4435, 78.3772, 1.3, ["hitech city", "hitec"]], ["Kukatpally", 17.4948, 78.3996, 0.9, ["kphb"]], ["Banjara Hills", 17.4156, 78.4347, 1.35, []],
      ["Manikonda", 17.402, 78.387, 0.95, []], ["Miyapur", 17.496, 78.357, 0.85, []], ["Begumpet", 17.4447, 78.4664, 1.05, []]] },
    Mumbai: { center: [19.1, 72.88], zoom: 11, subreddits: ["mumbai"], base: [30000, 55000, 85000], areas: [
      ["Andheri West", 19.1364, 72.8296, 1.15, ["andheri w", "lokhandwala"]], ["Powai", 19.1176, 72.906, 1.2, ["hiranandani"]], ["Bandra West", 19.0596, 72.8295, 1.6, ["bandra w", "bandra"]],
      ["Goregaon East", 19.1663, 72.8526, 0.95, ["goregaon e", "goregaon"]], ["Malad West", 19.1874, 72.8484, 0.9, ["malad w", "malad"]], ["Thane West", 19.2183, 72.9781, 0.7, ["thane"]],
      ["Chembur", 19.0522, 72.9005, 0.95, []], ["Lower Parel", 18.998, 72.8302, 1.5, ["parel"]], ["Vashi", 19.0771, 72.9986, 0.75, ["navi mumbai"]]] },
  };
  const api = { CITIES: C, cityNames: Object.keys(C) };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RentCities = api;
})(this);
