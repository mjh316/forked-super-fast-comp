namespace sj {
enum class error_code { ok, fail };
enum mode { m0, m1 };
struct document { int value; };
struct impl {
    virtual ~impl() = default;
    virtual error_code parse(const unsigned char *buf, unsigned long len, document &doc, mode m) noexcept = 0;
};
error_code run_parse(impl &i, document &d) noexcept;
}
namespace sj { error_code run_parse(impl& i, document& d) noexcept { return i.parse(nullptr, 0, d, m1); } }
