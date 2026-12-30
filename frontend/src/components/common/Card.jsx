export const Card = ({ children, className = '', padding = 'p-6', hover = false, ...props }) => {
  return (
    <div
      className={`bg-white border border-slate-200/80 rounded-2xl shadow-xs ${
        hover ? 'transition-all duration-200 hover:border-indigo-200 hover:shadow-md hover:shadow-slate-200/50' : ''
      } ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
