#include <string>
namespace boost { template<class Ch, class Tr> class basic_string_view; namespace core {
template<class Ch> class basic_string_view { Ch const* p_; std::size_t n_;
    
    
    constexpr basic_string_view( std::basic_string_view<Ch, std::char_traits<Ch> > const& str ) noexcept: p_( str.data() ), n_( str.size() ) {} };
typedef basic_string_view<char> string_view;}}
int main() { static_assert(__is_trivially_copyable(boost::core::string_view));}
