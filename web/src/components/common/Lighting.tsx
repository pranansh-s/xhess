const Lighting = () => {
  return (
    <group>
      <hemisphereLight args={['#d9eef2', '#12262c', 1.35]} />
      <directionalLight position={[6, 8, 5]} intensity={2.4} color="#f4e7d3" />
      <directionalLight position={[-6, 3, 2]} intensity={0.9} color="#abc3e7" />
      <directionalLight position={[0, -4, 6]} intensity={0.55} color="#76c5d1" />
      <ambientLight intensity={0.2} color="#8fa3c7" />
      <pointLight position={[0, 10, 0]} intensity={0.4} color="#ffffff" />
    </group>
  );
};

export default Lighting;
