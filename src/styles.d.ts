// webpack processes global styles and returns class names for SCSS Modules.
declare module '*.css' {}
declare module '*.module.scss' {
  const classes: Readonly<Record<string, string>>;
  export default classes;
}
declare module '*.scss' {}
