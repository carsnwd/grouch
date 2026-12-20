declare module "*.css";
declare module "virtual:season-data" {
  const data: import("@grouch/core").SeasonData;
  export default data;
}
