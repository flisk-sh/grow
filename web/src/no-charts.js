// The kit's menu can draw a small line over time (web/kit/Chart.tsx). Grow's menu has no numbers to draw, so the chart library stays
// out of the one file every visitor loads. A row with a `trend` needs recharts in package.json and this file gone.
const none = () => null;
export {none as Bar, none as BarChart, none as CartesianGrid, none as Line, none as LineChart, none as ResponsiveContainer, none as Text, none as Tooltip, none as XAxis, none as YAxis};
