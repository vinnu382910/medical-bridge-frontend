import Spinner from 'react-bootstrap/Spinner';

const Loader = ({ text = 'Loading...' }) => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 loader-wrap">
      <div className="loader-spinner">
        <Spinner animation="border" variant="primary" />
      </div>
      <p className="mt-3 mb-0 text-muted">{text}</p>
      <div className="loader-dots mt-2" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
};

export default Loader;
