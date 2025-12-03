import { Button } from './ui/button';

const SubmitButton = ({ children, loading, disabled, ...props }) => {
  return (
    <Button
      type="submit"
      disabled={disabled || loading}
      {...props}
    >
      {loading ? '⏳ Processing...' : children}
    </Button>
  );
};

export default SubmitButton;