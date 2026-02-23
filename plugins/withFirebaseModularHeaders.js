const { withPodfile } = require('@expo/config-plugins');

module.exports = function withFirebaseModularHeaders(config) {
  return withPodfile(config, (config) => {
    // 1. Modular headers ekle
    if (!config.modResults.contents.includes('use_modular_headers!')) {
      config.modResults.contents = "use_modular_headers!\n" + config.modResults.contents;
    }

    // 2. gRPC ve Firebase static framework ayarı (pre_install içine sızıyoruz)
    // Eğer pre_install yoksa oluşturur, varsa içine ekleme yapar.
    const firebaseFix = `
    installer.pod_targets.each do |pod|
      if pod.name.start_with?('gRPC') || pod.name.start_with?('Firebase') || pod.name.start_with?('Google')
        def pod.build_type; Pod::BuildType.static_framework; end
      end
    end`;

    if (!config.modResults.contents.includes("pod.name.start_with?('gRPC')")) {
      config.modResults.contents = config.modResults.contents.replace(
        /post_install do \|installer\|/g,
        `pre_install do |installer|\n${firebaseFix}\nend\n\npost_install do |installer|`
      );
    }

    return config;
  });
};