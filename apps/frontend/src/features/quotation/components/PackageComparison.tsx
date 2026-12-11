
import { weddingPackages } from "../data/packages";

export default function PackageComparison() {
  return (
    <section
      id="compare"
      className="bg-[#f7f4ed] px-5 pb-24 text-[#242018] sm:pb-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#987747]">
            Side by side
          </p>

          <h2 className="font-serif text-4xl sm:text-5xl">
            Compare the packages.
          </h2>

          <p className="mt-4 text-sm text-[#756d61]">
            Find the coverage that feels right for your celebration.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#ded7c9] bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="bg-[#201b15] text-white">
                <th className="w-[28%] px-6 py-5 text-sm font-medium">
                  Package Details
                </th>

                {weddingPackages.map((pkg) => (
                  <th
                    key={pkg.id}
                    className="px-6 py-5 text-center font-serif text-xl"
                  >
                    {pkg.name}
                    <span className="mt-2 block font-sans text-sm font-normal text-[#d9b879]">
                      ₹{pkg.price.toLocaleString("en-IN")}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr className="border-b border-[#e9e3d8] bg-[#faf8f3]">
                <th className="px-6 py-5 text-sm font-semibold">
                  Included Photographs
                </th>

                {weddingPackages.map((pkg) => (
                  <td key={pkg.id} className="px-6 py-5 text-center text-sm">
                    {pkg.photoCount}
                  </td>
                ))}
              </tr>

              {[
                "Traditional video coverage",
                "Cinematic video",
                "Traditional photography",
                "Candid photography",
                "Drone coverage",
                "Invitation video",
                "Cinematic highlight film",
                "Premium album",
                "Live video broadcast",
                "Instagram reels",
              ].map((feature) => (
                <tr
                  key={feature}
                  className="border-b border-[#e9e3d8] last:border-0"
                >
                  <th className="px-6 py-5 text-sm font-medium text-[#625b50]">
                    {feature}
                  </th>

                  {weddingPackages.map((pkg) => {
                    const normalized = pkg.inclusions.join(" ").toLowerCase();

                    const featureMap: Record<string, string[]> = {
                      "Traditional video coverage": ["traditional video"],
                      "Cinematic video": ["cinematic video"],
                      "Traditional photography": ["traditional photography"],
                      "Candid photography": ["candid photography"],
                      "Drone coverage": ["drone coverage"],
                      "Invitation video": ["invitation video"],
                      "Cinematic highlight film": ["cinematic highlight film"],
                      "Premium album": ["premium finish", "luxury finish"],
                      "Live video broadcast": ["live video broadcast"],
                      "Instagram reels": ["instagram reels"],
                    };

                    const included = featureMap[feature].some((term) =>
                      normalized.includes(term),
                    );

                    return (
                      <td
                        key={pkg.id}
                        className="px-6 py-5 text-center text-sm"
                      >
                        {included ? (
                          <span className="font-semibold text-[#987747]">
                            Included
                          </span>
                        ) : (
                          <span className="text-[#aaa397]">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-5 text-center text-xs leading-6 text-[#81796d]">
          This is a quick comparison of selected features. Please refer to
          individual package details for complete inclusions.
        </p>
      </div>
    </section>
  );
}
