const EmptyState = ({ title, subtitle }) => {
  return (
    <div className="empty-state text-center p-4">
      <h5 className="mb-2">{title}</h5>
      <p className="text-muted mb-0">{subtitle}</p>
    </div>
  );
};

export default EmptyState;