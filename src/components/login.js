import { auth, provider } from "./firebase";
import { signInWithPopup } from "firebase/auth";

function Login() {
  const handleLogin = async () => {
    const result = await signInWithPopup(auth, provider);
    console.log(result.user);
  };

  return <button onClick={handleLogin}>Sign in with Google</button>;
}

export default Login;