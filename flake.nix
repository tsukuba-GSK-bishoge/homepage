{
  description = "Development environment for the tsukuba-GSK-bishoge/homepage repository.";
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    inputs:
    inputs.flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = inputs.nixpkgs.legacyPackages.${system};
      in
      {
        devShells.default = pkgs.mkShell {
          packages = with pkgs; [
            # .node-version・Dockerfile と同じメジャーバージョン
            nodejs_24
            agent-browser
            # コミット時のチェック (lefthook.yml) で使う
            gitleaks
          ];
        };
      }
    );
}

