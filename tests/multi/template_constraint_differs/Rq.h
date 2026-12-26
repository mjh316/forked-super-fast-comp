#pragma once
template <class T> requires (sizeof(T) > 1) struct Rq { int v = 1; }; template <class T> constexpr bool ok = requires { typename Rq<T>; };
