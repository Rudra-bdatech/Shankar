import Layout from "./components/Layout.jsx";

export default function App({ route }) {
  const Page = route.component;
  return (
    <Layout path={route.path}>
      <Page />
    </Layout>
  );
}
